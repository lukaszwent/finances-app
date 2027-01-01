import { BaseEntity } from './base-entity.model';

export interface Category extends BaseEntity {
    name: string;
    icon: string;
    isSystem: boolean;
}

export interface SaveCategoryInput {
    id?: string;
    name: string;
    icon: string;
}

export interface CategoryIconOption {
    name: string;
    label: string;
}

export const DEFAULT_SYSTEM_CATEGORIES: readonly { name: string; icon: string }[] = [
    { name: 'Kredyt hipoteczny', icon: 'home' },
    { name: 'Ubezpieczenie', icon: 'shield' },
    { name: 'Wspólnota / Czynsz', icon: 'apartment' },
    { name: 'Prąd i Media', icon: 'bolt' },
    { name: 'Jedzenie i Dom', icon: 'shopping_cart' },
    { name: 'Transport', icon: 'directions_car' },
    { name: 'Zdrowie', icon: 'medical_services' },
    { name: 'Rozrywka', icon: 'movie' },
    { name: 'Inne', icon: 'category' },
];

export const CATEGORY_ICON_OPTIONS: readonly CategoryIconOption[] = [
    { name: 'home', label: 'Dom' },
    { name: 'shield', label: 'Ubezpieczenie' },
    { name: 'apartment', label: 'Mieszkanie' },
    { name: 'bolt', label: 'Media' },
    { name: 'shopping_cart', label: 'Zakupy' },
    { name: 'directions_car', label: 'Auto' },
    { name: 'medical_services', label: 'Zdrowie' },
    { name: 'movie', label: 'Rozrywka' },
    { name: 'category', label: 'Inne' },
    { name: 'restaurant', label: 'Jedzenie' },
    { name: 'pets', label: 'Zwierzęta' },
    { name: 'school', label: 'Edukacja' },
    { name: 'child_care', label: 'Dzieci' },
    { name: 'fitness_center', label: 'Sport' },
    { name: 'flight', label: 'Podróże' },
    { name: 'savings', label: 'Oszczędności' },
    { name: 'payments', label: 'Płatności' },
    { name: 'wifi', label: 'Internet' },
    { name: 'checkroom', label: 'Ubrania' },
    { name: 'subscriptions', label: 'Subskrypcje' },
    { name: 'local_gas_station', label: 'Paliwo' },
];
