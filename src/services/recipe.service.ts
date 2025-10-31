import { Injectable, signal, inject } from '@angular/core';
import { MaterialService } from './material.service';

export interface Ingredient {
  materialId: number;
  name: string;
  grams: number;
}

export interface RecipeStep {
  description: string;
  time: number; // in total minutes
}

export interface Recipe {
  id: number;
  name: string;
  price: number;
  description: string;
  photoUrls: string[];
  ingredients: Ingredient[];
  steps: RecipeStep[];
}

@Injectable({
  providedIn: 'root'
})
export class RecipeService {
  private materialService = inject(MaterialService);
  
  recipes = signal<Recipe[]>([
    {
      id: 1,
      name: 'Pan de Campo Clásico',
      price: 1800,
      description: 'Un pan rústico y delicioso con una corteza crujiente y una miga suave, perfecto para cualquier ocasión.',
      photoUrls: [
        'https://picsum.photos/seed/pancampo1/600/800',
        'https://picsum.photos/seed/pancampo2/600/800',
        'https://picsum.photos/seed/pancampo3/600/800',
      ],
      ingredients: [
        { materialId: 1, name: 'Harina 0000', grams: 500 },
        { materialId: 2, name: 'Levadura Fresca', grams: 25 },
        { materialId: 3, name: 'Azúcar Blanca', grams: 10 },
        { materialId: 10, name: 'Sal Fina', grams: 10 }
      ],
      steps: [
        { description: 'Amasado', time: 0 },
        { description: '1ra Fermentación', time: 0.1667 },
        { description: 'Formado', time: 0 },
        { description: '2da Fermentación', time: 0.1667 },
        { description: 'Horneado', time: 0.1667 },
        { description: 'Empaquetado', time: 0 }
      ]
    },
    {
      id: 2,
      name: 'Brownies de Chocolate y Nueces',
      price: 4500,
      description: 'Brownies extra húmedos y chocolatados, cargados de nueces crujientes. El postre perfecto para los amantes del chocolate.',
      photoUrls: [
        'https://picsum.photos/seed/brownie1/600/800',
        'https://picsum.photos/seed/brownie2/600/800',
      ],
      ingredients: [
        { materialId: 7, name: 'Chocolate Cobertura 70%', grams: 200 },
        { materialId: 4, name: 'Mantequilla sin Sal', grams: 150 },
        { materialId: 3, name: 'Azúcar Blanca', grams: 200 },
        { materialId: 5, name: 'Huevos de Campo (x6)', grams: 150 },
        { materialId: 1, name: 'Harina 0000', grams: 100 },
        { materialId: 8, name: 'Nueces', grams: 100 }
      ],
      steps: [
        { description: 'Mezclado', time: 0 },
        { description: 'Horneado', time: 0.1667 },
        { description: 'Enfriamiento', time: 0.1667 },
        { description: 'Empaquetado', time: 0 }
      ]
    },
    {
        id: 3,
        name: 'Medialunas de Mantequilla',
        price: 4200,
        description: 'Clásicas medialunas argentinas, suaves, aireadas y con un inconfundible sabor a mantequilla.',
        photoUrls: [
          'https://picsum.photos/seed/medialuna1/600/800',
          'https://picsum.photos/seed/medialuna2/600/800',
          'https://picsum.photos/seed/medialuna3/600/800',
          'https://picsum.photos/seed/medialuna4/600/800',
        ],
        ingredients: [
            { materialId: 1, name: 'Harina 0000', grams: 500 },
            { materialId: 6, name: 'Leche Entera', grams: 250 },
            { materialId: 2, name: 'Levadura Fresca', grams: 25 },
            { materialId: 3, name: 'Azúcar Blanca', grams: 75 },
            { materialId: 4, name: 'Mantequilla sin Sal', grams: 250 },
            { materialId: 5, name: 'Huevos de Campo (x6)', grams: 50 },
            { materialId: 10, name: 'Sal Fina', grams: 5 }
        ],
        steps: [
            { description: 'Amasado', time: 0 },
            { description: '1ra Fermentación', time: 0.1667 },
            { description: 'Empaste y Pliegues', time: 0.1667 },
            { description: 'Formado', time: 0 },
            { description: '2da Fermentación', time: 0.1667 },
            { description: 'Horneado', time: 0.1667 },
            { description: 'Empaquetado', time: 0 }
        ]
    }
  ]);

  addRecipe(recipe: Omit<Recipe, 'id'>) {
    const newRecipe: Recipe = {
      id: Date.now(),
      ...recipe
    };
    this.recipes.update(recipes => [...recipes, newRecipe]);
  }

  updateRecipe(updatedRecipe: Recipe) {
    this.recipes.update(recipes =>
      recipes.map(rec => (rec.id === updatedRecipe.id ? updatedRecipe : rec))
    );
  }

  deleteRecipe(id: number) {
    this.recipes.update(recipes => recipes.filter(rec => rec.id !== id));
  }
  
  getRecipeById(id: number): Recipe | undefined {
    return this.recipes().find(r => r.id === id);
  }

  calculateIngredientsCost(ingredients: Ingredient[]): number {
    const materials = this.materialService.materials();
    return ingredients.reduce((total, ing) => {
      const material = materials.find(m => m.id === ing.materialId);
      if (!material || material.grams === 0) {
        return total;
      }
      return total + (material.price / material.grams * ing.grams);
    }, 0);
  }
}
