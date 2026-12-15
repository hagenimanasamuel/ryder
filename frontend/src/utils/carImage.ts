export function getVehicleImageUrl(vehicle?: {
  make?: string | null;
  model?: string | null;
  imageUrl?: string | null;
}): string {
  if (vehicle?.imageUrl) return vehicle.imageUrl;
  const text = `${vehicle?.make ?? ''} ${vehicle?.model ?? ''}`.toLowerCase();
  if (text.includes('rav4') || text.includes('rav 4')) {
    return '/assets/cars/rav4.jpg';
  }
  if (
    text.includes('suv') ||
    text.includes('tucson') ||
    text.includes('cr-v') ||
    text.includes('prado') ||
    text.includes('sportage') ||
    text.includes('x-trail') ||
    text.includes('harrier')
  ) {
    return '/assets/cars/tucson.jpg';
  }
  if (
    text.includes('wish') ||
    text.includes('noah') ||
    text.includes('voxy') ||
    text.includes('minivan') ||
    text.includes('carpool') ||
    text.includes('hiace')
  ) {
    return '/assets/cars/wish.jpg';
  }
  return '/assets/cars/corolla.jpg';
}
