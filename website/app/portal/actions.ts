'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { fal } from '@fal-ai/client';
import sharp from 'sharp';
import { requireDealer, requireUser, userDb } from '@/lib/supabase/server';
import { BODIES, DRIVETRAINS, FEATURES, FUELS, TRANSMISSIONS, type Car, type CarStatus } from '@/lib/types';
import { resolveCanadianPostalCode } from '@/lib/nearby';

export type Result = { ok: boolean; message: string };
type DbError = { code?: string; message: string };

async function collectUnlinkedPhotos(db: Awaited<ReturnType<typeof userDb>>) {
  const { data, error } = await db.rpc('claim_car_photo_gc');
  if (error) { console.error('Could not claim unlinked car photos:', error.message); return; }
  const objectPaths: string[] = (data ?? []).map((row: { object_path: string }) => row.object_path);
  if (!objectPaths.length) return;

  const storagePaths = objectPaths.flatMap(path => [path, path.replace(/\.(webp|jpg)$/, '_s.$1')]);
  const { error: storageError } = await db.storage.from('car-photos').remove(storagePaths);
  const { error: finishError } = await db.rpc('finish_car_photo_gc', {
    p_paths: objectPaths,
    p_deleted: !storageError,
  });
  if (storageError) console.error('Could not remove unlinked car photos:', storageError.message);
  if (finishError) console.error('Could not finish car photo cleanup:', finishError.message);
}

const say = (e: DbError) => {
  if (e.code === 'P0001') return e.message;
  if (e.code === '23505') return 'That is already in use.';
  if (e.code === '23514' || e.code === '22003') return 'One of those values is out of range. Check the numbers and links.';
  console.error(e.code, e.message); return 'That didn\u2019t save. Please try again.';
};
const text = (f: FormData, k: string) => String(f.get(k) ?? '').trim();

export async function signOut() { await (await userDb()).auth.signOut(); redirect('/'); }

export async function join(_: Result | null, f: FormData): Promise<Result> {
  const { db, user } = await requireUser();
  const row = { name: text(f, 'name'), omvic: text(f, 'omvic'), city: text(f, 'city') }, phone = text(f, 'phone');
  const postalCode = resolveCanadianPostalCode(text(f, 'postalCode'));
  if (row.name.length < 2 || row.omvic.length < 4 || row.city.length < 2 || phone.replace(/\D/g, '').length < 10) return { ok: false, message: 'Fill in every box. The phone number needs its area code.' };
  if (!postalCode) return { ok: false, message: 'Enter a valid Canadian dealership postal code.' };
  let { data } = await db.from('dealers').select('id').eq('owner', user.id).maybeSingle();
  if (data) { const { error } = await db.from('dealers').update(row).eq('id', data.id); if (error) return { ok: false, message: say(error) }; }
  else { const r = await db.from('dealers').insert({ ...row, owner: user.id }).select('id').single(); if (r.error) return { ok: false, message: say(r.error) }; data = r.data; }
  const { error } = await db.from('dealer_private').upsert({ dealer_id: data!.id, phone, email: user.email, ...postalCode });
  if (error) return { ok: false, message: say(error) };
  redirect('/portal');
}

const pick = (list: string[], v: string | undefined) => list.find(x => x.toLowerCase() === v?.toLowerCase()) ?? null;
const grade = (v: unknown): Car['tires_status'] => v === 'red' || v === 'yellow' || v === 'green' ? v : null;
// Looks the VIN up in the free US government decoder, which also covers cars sold in Canada.
async function decode(vin: string): Promise<Partial<Car>> {
  try {
    const res = await fetch(`${process.env.VIN_API || 'https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues'}/${vin}?format=json`, { signal: AbortSignal.timeout(8000) });
    const r = (await res.json()).Results?.[0] as Record<string, string> | undefined;
    if (!r?.Make) return {};
    const b = r.BodyClass ?? '', d = r.DriveType ?? '', fuel = r.FuelTypePrimary ?? '', el = r.ElectrificationLevel ?? '';
    const words = (s: string) => s.length <= 3 ? s : s.toLowerCase().replace(/(^|[\s-])\w/g, m => m.toUpperCase());
    const year = Number(r.ModelYear), seats = Number(r.Seats);
    return {
      year: year >= 1950 && year <= 2100 ? year : null, make: words(r.Make).slice(0, 40), model: (r.Model || '').slice(0, 60) || null, trim: (r.Trim || r.Series || '').slice(0, 60) || null,
      body: /sport utility|suv|crossover/i.test(b) ? 'SUV' : /pickup|truck/i.test(b) ? 'Truck' : /van/i.test(b) ? 'Van' : /wagon/i.test(b) ? 'Wagon' : /hatchback/i.test(b) ? 'Hatchback' : /convertible/i.test(b) ? 'Convertible' : /coupe/i.test(b) ? 'Coupe' : /sedan/i.test(b) ? 'Sedan' : null,
      drivetrain: /awd|all.?wheel/i.test(d) ? 'AWD' : /4wd|4x4|4-wheel/i.test(d) ? '4WD' : /fwd|front/i.test(d) ? 'FWD' : /rwd|rear/i.test(d) ? 'RWD' : null,
      fuel: /phev|plug-in/i.test(el) ? 'Plug-in hybrid' : /bev/i.test(el) || /^electric/i.test(fuel) ? 'Electric' : /hev|hybrid/i.test(el) ? 'Hybrid' : /diesel/i.test(fuel) ? 'Diesel' : /gasoline/i.test(fuel) ? 'Gas' : null,
      transmission: /manual/i.test(r.TransmissionStyle ?? '') && !/automat/i.test(r.TransmissionStyle) ? 'Manual' : r.TransmissionStyle ? 'Automatic' : null,
      seats: seats >= 1 && seats <= 15 ? seats : null,
    };
  } catch { return {}; }
}

export async function startCar(_: Result | null, f: FormData): Promise<Result> {
  const { db, dealer } = await requireDealer();
  const vin = text(f, 'vin').toUpperCase().replace(/[\s-]/g, ''), skip = f.get('skip') === '1';
  if (!skip && !/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) return { ok: false, message: 'A VIN has 17 letters and numbers, and never uses I, O or Q. Check it and try again.' };
  const found = skip ? {} : await decode(vin);
  const { data, error } = await db.from('cars').insert({ ...found, vin: skip ? null : vin, dealer_id: dealer.id }).select('id').single();
  if (error) return { ok: false, message: say(error) };
  redirect(`/portal/cars/${data.id}${skip ? '' : found.make ? '?vin=found' : '?vin=missing'}`);
}

export async function removeCarPhotoBackground(id: string, path: string): Promise<Result & { photoPath?: string }> {
  const { db, dealer } = await requireDealer();
  if (!/^[0-9a-f-]{36}$/i.test(id) || typeof path !== 'string' || !path.startsWith(`${dealer.id}/${id}/`) || !/^[0-9a-f-]{36}\.(webp|jpg)$/i.test(path.slice(`${dealer.id}/${id}/`.length))) {
    return { ok: false, message: 'That photo can’t be processed.' };
  }
  if (!process.env.FAL_KEY) return { ok: false, message: 'Background removal is not configured.' };
  const { data: car } = await db.from('cars').select('photos,features').eq('id', id).eq('dealer_id', dealer.id).maybeSingle<{ photos: { path: string; studio?: boolean; view?: 'exterior' | 'interior' }[]; features: { t: string; p?: string }[] }>();
  if (!car) return { ok: false, message: 'That car isn’t yours to edit.' };
  if (!car.photos.some(photo => photo.path === path)) return { ok: false, message: 'That photo isn’t on this car.' };

  const storage = db.storage.from('car-photos');
  const { data: source, error: downloadError } = await storage.download(path);
  if (downloadError || !source) return { ok: false, message: 'The photo could not be opened.' };
  if (source.size > 8 * 1024 * 1024) return { ok: false, message: 'This photo is too large to process.' };
  const mime = source.type === 'image/jpeg' ? 'image/jpeg' : source.type === 'image/webp' ? 'image/webp' : source.type === 'image/png' ? 'image/png' : '';
  if (!mime) return { ok: false, message: 'Use a JPG, PNG, or WebP photo.' };

  const generatedPaths: string[] = [];
  try {
    fal.config({ credentials: process.env.FAL_KEY });
    const input = Buffer.from(await source.arrayBuffer());
    const result = await fal.subscribe('fal-ai/birefnet/v2', { input: { image_url: `data:${mime};base64,${input.toString('base64')}` } });
    const imageUrl = (result.data as { image?: { url?: string } }).image?.url;
    if (!imageUrl) throw new Error('Background service returned no image');
    const parsedImageUrl = new URL(imageUrl);
    if (parsedImageUrl.protocol !== 'https:' || !(parsedImageUrl.hostname === 'fal.media' || parsedImageUrl.hostname.endsWith('.fal.media'))) throw new Error('Background service returned an untrusted image host');
    const response = await fetch(parsedImageUrl, { signal: AbortSignal.timeout(30_000) });
    const length = Number(response.headers.get('content-length') ?? 0), maxResultBytes = 20 * 1024 * 1024;
    if (!response.ok || (length && length > maxResultBytes) || !response.body) throw new Error('Background result could not be downloaded');
    const reader = response.body.getReader(), chunks: Uint8Array[] = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > maxResultBytes) { await reader.cancel(); throw new Error('Background result is too large'); }
        chunks.push(value);
      }
    } finally { reader.releaseLock(); }
    if (!total) throw new Error('Background result is empty');
    const resultImage = Buffer.concat(chunks.map(chunk => Buffer.from(chunk)), total);
    const processed = await sharp(resultImage, { limitInputPixels: 40_000_000 })
      .rotate().resize({ width: 1920, height: 1920, fit: 'inside', withoutEnlargement: true }).webp({ quality: 84 }).toBuffer();
    const small = await sharp(processed, { limitInputPixels: 40_000_000 }).resize({ width: 480, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
    const directory = path.slice(0, path.lastIndexOf('/') + 1), photoPath = `${directory}${crypto.randomUUID()}.webp`, thumbPath = photoPath.replace(/\.webp$/i, '_s.webp');
    const { error: thumbError } = await storage.upload(thumbPath, small, { contentType: 'image/webp', cacheControl: '31536000' });
    if (thumbError) throw thumbError;
    generatedPaths.push(thumbPath);
    const { error: imageError } = await storage.upload(photoPath, processed, { contentType: 'image/webp', cacheControl: '31536000' });
    if (imageError) throw imageError;
    generatedPaths.push(photoPath);

    const { data: latestCar } = await db.from('cars').select('photos,features,updated_at').eq('id', id).eq('dealer_id', dealer.id).maybeSingle<{ photos: { path: string; studio?: boolean; view?: 'exterior' | 'interior' }[]; features: { t: string; p?: string }[]; updated_at: string }>();
    if (!latestCar || !latestCar.photos.some(photo => photo.path === path)) throw new Error('The photo changed while it was being processed');
    const photos = latestCar.photos.map(photo => photo.path === path ? { ...photo, path: photoPath, studio: true } : photo);
    const features = latestCar.features.map(feature => feature.p === path ? { ...feature, p: photoPath } : feature);
    const { data: updated, error: updateError } = await db.from('cars').update({ photos, features }).eq('id', id).eq('dealer_id', dealer.id).eq('updated_at', latestCar.updated_at).select('id');
    if (updateError || !updated?.length) throw updateError ?? new Error('Car changed while the photo was being processed');
    await collectUnlinkedPhotos(db);
    revalidatePath(`/portal/cars/${id}`); revalidatePath(`/cars/${id}`);
    return { ok: true, message: 'Background removed.', photoPath };
  } catch (error) {
    if (generatedPaths.length) await storage.remove(generatedPaths);
    console.error('Could not remove car photo background:', error);
    return { ok: false, message: 'Background removal didn’t finish. The uploaded photo is still available.' };
  }
}

export async function saveCar(id: string, c: Car): Promise<Result> {
  const { db, dealer } = await requireDealer();
  const n = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? v : null, whole = (v: unknown) => { const x = n(v); return x === null ? null : Math.round(x); };
  const amount = (v: unknown) => { const x = whole(v); return x !== null && x >= 0 && x <= 500000 ? x : null; };
  const t = (v: unknown, max: number) => typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null;
  const mine = `${dealer.id}/${id}/`;
  const photos = (Array.isArray(c.photos) ? c.photos : []).filter(p => typeof p?.path === 'string' && p.path.startsWith(mine) && !p.path.includes('..')).slice(0, 40).map(p => ({ path: p.path, studio: !!p.studio, view: p.view === 'interior' ? 'interior' as const : 'exterior' as const }));
  const features = (Array.isArray(c.features) ? c.features : []).filter(x => FEATURES.includes(x?.t)).map(x => ({ t: x.t, ...(photos.some(p => p.path === x.p) ? { p: x.p } : {}) }));
  const url = t(c.history_url, 500);
  if (url && !/^https:\/\//i.test(url)) return { ok: false, message: 'The history report link has to start with https://' };
  const { data, error } = await db.from('cars').update({
    year: whole(c.year), make: t(c.make, 40), model: t(c.model, 60), trim: t(c.trim, 60), km: whole(c.km), body: pick(BODIES, c.body ?? undefined), drivetrain: pick(DRIVETRAINS, c.drivetrain ?? undefined), fuel: pick(FUELS, c.fuel ?? undefined), transmission: pick(TRANSMISSIONS, c.transmission ?? undefined),
    colour: t(c.colour, 30), seats: whole(c.seats), cash_price: whole(c.cash_price), finance_price: whole(c.finance_price), finance_apr: n(c.finance_apr), finance_term: whole(c.finance_term), description: t(c.description, 4000) ?? '', history_url: url,
    tires: t(c.tires, 160), brakes: t(c.brakes, 160), battery: t(c.battery, 160), history: t(c.history, 300),
    safety_fee: amount(c.safety_fee), safety_included: c.safety_included === true,
    tires_status: grade(c.tires_status), brakes_status: grade(c.brakes_status), battery_status: grade(c.battery_status),
    photos, features,
  }).eq('id', id).eq('dealer_id', dealer.id).select('id');
  if (error) return { ok: false, message: say(error) };
  if (!data.length) return { ok: false, message: 'That car isn\u2019t yours to edit.' };
  await collectUnlinkedPhotos(db);
  return { ok: true, message: 'Saved' };
}

export async function setStatus(id: string, status: CarStatus): Promise<Result> {
  const { db, dealer } = await requireDealer();
  if (!['draft', 'live', 'sold'].includes(status)) return { ok: false, message: 'That can\u2019t be changed.' };
  const { data, error } = await db.from('cars').update({ status }).eq('id', id).eq('dealer_id', dealer.id).select('id');
  if (error) return { ok: false, message: say(error) };
  if (!data.length) return { ok: false, message: 'That car isn\u2019t yours to edit.' };
  revalidatePath('/portal'); revalidatePath(`/portal/cars/${id}`);
  return { ok: true, message: status === 'live' ? 'It\u2019s live.' : status === 'sold' ? 'Marked as sold.' : 'Taken off the site.' };
}

export async function deleteDraft(id: string) {
  const { db, dealer } = await requireDealer();
  const { data, error } = await db.from('cars').delete().eq('id', id).eq('dealer_id', dealer.id).eq('status', 'draft').is('published_at', null).select('id');
  if (error) console.error('Could not delete draft:', error.message);
  if (data?.length) await collectUnlinkedPhotos(db);
  redirect('/portal');
}

export async function answerRequest(f: FormData) {
  const { db, dealer } = await requireDealer();
  const status = text(f, 'status');
  if (!['confirmed', 'declined', 'new'].includes(status)) return;
  await db.from('requests').update({ status }).eq('id', text(f, 'id')).eq('dealer_id', dealer.id);
  revalidatePath('/portal');
}

export async function saveDealerSettings(_: Result | null, f: FormData): Promise<Result> {
  const { db, dealer } = await requireDealer();
  const city = text(f, 'city'), phone = text(f, 'phone');
  const postalCode = resolveCanadianPostalCode(text(f, 'postalCode'));
  if (city.length < 2 || city.length > 60) return { ok: false, message: 'Enter a city between 2 and 60 characters.' };
  if (phone.length > 30 || phone.replace(/\D/g, '').length < 10) return { ok: false, message: 'Enter a phone number with its area code.' };
  if (!postalCode) return { ok: false, message: 'Enter a valid Canadian dealership postal code.' };

  const { error: dealerError } = await db.from('dealers').update({ city }).eq('id', dealer.id);
  if (dealerError) return { ok: false, message: say(dealerError) };
  const { error: privateError } = await db.from('dealer_private').update({ phone, ...postalCode }).eq('dealer_id', dealer.id);
  if (privateError) return { ok: false, message: say(privateError) };

  revalidatePath('/portal'); revalidatePath('/portal/settings'); revalidatePath('/dealers');
  return { ok: true, message: 'Dealership details saved.' };
}

export async function replyReport(_: Result | null, f: FormData): Promise<Result> {
  const { db } = await requireDealer();
  const { error } = await db.rpc('reply_report', { report: text(f, 'id'), reply: text(f, 'reply') });
  if (error) return { ok: false, message: say(error) };
  revalidatePath('/portal');
  return { ok: true, message: 'Reply sent.' };
}

export async function newPassword(_: Result | null, f: FormData): Promise<Result> {
  const { db } = await requireUser();
  const password = String(f.get('password') ?? '');
  if (password.length < 10) return { ok: false, message: 'Use 10 characters or more.' };
  const { error } = await db.auth.updateUser({ password });
  if (error) return { ok: false, message: error.message };
  redirect('/portal');
}
