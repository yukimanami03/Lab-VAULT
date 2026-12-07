import { useEffect, useState } from 'react';
import { Cpu, Network, Package, Projector } from 'lucide-react';
import { equipmentThumbnailStyles as s } from '../styles/EquipmentThumbnail.styles';
import { EquipmentCategory } from '../types/lab';

import mcuImg from '../assets/images/equip_microcontroller_kit_1795658540921.jpg';
import netImg from '../assets/images/equip_networking_gear_1795658541159.jpg';
import projectorImg from '../assets/images/equip_wireless_projector_1795659639195.jpg';

const CATEGORY_IMAGE_MAP: Record<string, string> = {
  Microcontrollers: mcuImg,
  Networking: netImg,
  'Audio / Visual': projectorImg,
};

function resolveEquipmentPhoto(name: string, category: EquipmentCategory): string {
  const lowerName = name.toLowerCase();
  const lowerCat = category.toLowerCase();
  if (lowerName.includes('projector') || lowerCat.includes('audio') || lowerCat.includes('visual')) {
    return projectorImg;
  }
  if (lowerCat.includes('network') || lowerName.includes('router') || lowerName.includes('switch')) {
    return netImg;
  }
  return CATEGORY_IMAGE_MAP[category] ?? mcuImg;
}

function FallbackIcon({ category }: { category: EquipmentCategory }) {
  switch (category) {
    case 'Microcontrollers':
      return <Cpu className={s.fallbackIcon} />;
    case 'Networking':
      return <Network className={s.fallbackIcon} />;
    case 'Audio / Visual':
      return <Projector className={s.fallbackIcon} />;
    default:
      return <Package className={s.fallbackIcon} />;
  }
}

export function EquipmentThumbnail({
  category,
  name,
  imageUrl,
  className = 'w-full h-44',
}: {
  category: EquipmentCategory;
  name: string;
  imageUrl?: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const trimmedCustom = imageUrl?.trim();
  const src = trimmedCustom || resolveEquipmentPhoto(name, category);

  useEffect(() => {
    setFailed(false);
  }, [trimmedCustom, name, category]);

  if (failed || !src) {
    return (
      <div className={s.fallbackContainer(className)}>
        <FallbackIcon category={category} />
        <span className={s.fallbackLabel}>{category}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`${name} — ${category}`}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={s.image(className)}
    />
  );
}
