export interface ShopResponse {
  success: boolean;
  message: string;
  shops?: Shop[];
}

export interface ShopLocation {
  type: "Point";
  coordinates: [number, number];
}

export interface ShopPricing {
  blackAndWhite: number;
  colorPrint: number;
  lamination: number;
  binding: number;
}

export interface Shop {
  _id: string;
  shopName: string;
  ownerId: string;

  address: string;
  location: ShopLocation;
  locationUrl: string;

  openingHours: string;
  isActive: boolean;

  pricing: ShopPricing;
  rating: number;
  services: string[];
  documents: string[];

  createdAt: string;
}
