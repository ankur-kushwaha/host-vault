'use client';

import React from 'react';
import {
  Sofa,
  BedDouble,
  BedSingle,
  UtensilsCrossed,
  Bath,
  Sun,
  DoorOpen,
} from 'lucide-react';

export function RoomIcon({ type, className = 'w-4 h-4' }: { type: string; className?: string }) {
  switch (type) {
    case 'sofa':
      return <Sofa className={className} />;
    case 'bed-double':
      return <BedDouble className={className} />;
    case 'bed-single':
      return <BedSingle className={className} />;
    case 'utensils':
      return <UtensilsCrossed className={className} />;
    case 'bath':
      return <Bath className={className} />;
    case 'sun':
      return <Sun className={className} />;
    default:
      return <DoorOpen className={className} />;
  }
}
