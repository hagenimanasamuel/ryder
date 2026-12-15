import type { ImageSourcePropType } from 'react-native';
import type { Vehicle } from '../types';

const photos = {
  tucson: require('../../assets/cars/tucson.jpg') as ImageSourcePropType,
  rav4: require('../../assets/cars/rav4.jpg') as ImageSourcePropType,
  corolla: require('../../assets/cars/corolla.jpg') as ImageSourcePropType,
  wish: require('../../assets/cars/wish.jpg') as ImageSourcePropType,
};

export function getVehiclePhoto(vehicle?: Pick<Vehicle, 'make' | 'model'> | null): ImageSourcePropType {
  const text = `${vehicle?.make ?? ''} ${vehicle?.model ?? ''}`.toLowerCase();
  if (text.includes('rav4') || text.includes('rav 4')) return photos.rav4;
  if (
    text.includes('suv') ||
    text.includes('tucson') ||
    text.includes('cr-v') ||
    text.includes('prado') ||
    text.includes('sportage') ||
    text.includes('x-trail')
  ) {
    return photos.tucson;
  }
  if (
    text.includes('wish') ||
    text.includes('noah') ||
    text.includes('voxy') ||
    text.includes('minivan') ||
    text.includes('hiace')
  ) {
    return photos.wish;
  }
  return photos.corolla;
}
