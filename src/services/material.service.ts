import { Injectable, signal } from '@angular/core';

export interface Material {
  id: number;
  name: string;
  price: number;
  grams: number;
}

@Injectable({
  providedIn: 'root'
})
export class MaterialService {
  materials = signal<Material[]>([
    { id: 1, name: 'Harina 0000', price: 650, grams: 1000 },
    { id: 2, name: 'Levadura Fresca', price: 550, grams: 50 },
    { id: 3, name: 'Azúcar Blanca', price: 800, grams: 1000 },
    { id: 4, name: 'Mantequilla sin Sal', price: 2500, grams: 200 },
    { id: 5, name: 'Huevos de Campo (x6)', price: 900, grams: 300 },
    { id: 6, name: 'Leche Entera', price: 580, grams: 1000 },
    { id: 7, name: 'Chocolate Cobertura 70%', price: 3000, grams: 500 },
    { id: 8, name: 'Nueces', price: 2800, grams: 250 },
    { id: 9, name: 'Esencia de Vainilla', price: 1200, grams: 100 },
    { id: 10, name: 'Sal Fina', price: 500, grams: 500 }
  ]);

  addMaterial(material: Omit<Material, 'id'>) {
    const newMaterial: Material = {
      id: Date.now(),
      ...material
    };
    this.materials.update(materials => [...materials, newMaterial]);
  }

  updateMaterial(updatedMaterial: Material) {
    this.materials.update(materials =>
      materials.map(mat => (mat.id === updatedMaterial.id ? updatedMaterial : mat))
    );
  }

  deleteMaterial(id: number) {
    this.materials.update(materials => materials.filter(mat => mat.id !== id));
  }
}
