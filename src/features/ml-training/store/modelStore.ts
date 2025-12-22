'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { MLModel, ModelStatus } from '../types';

interface ModelState {
  models: MLModel[];
  addModel: (model: Omit<MLModel, 'id' | 'createdAt'>) => string;
  updateModel: (id: string, updates: Partial<MLModel>) => void;
  deleteModel: (id: string) => void;
  getModel: (id: string) => MLModel | undefined;
  getModelsByStatus: (status: ModelStatus) => MLModel[];
  clearModels: () => void;
}

export const useModelStore = create<ModelState>()(
  persist(
    (set, get) => ({
      models: [],

      addModel: (modelData) => {
        const id = `model-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const newModel: MLModel = {
          ...modelData,
          id,
          createdAt: new Date().toISOString(),
        };
        
        set((state) => ({
          models: [...state.models, newModel],
        }));
        
        return id;
      },

      updateModel: (id, updates) => {
        set((state) => ({
          models: state.models.map((model) =>
            model.id === id ? { ...model, ...updates } : model
          ),
        }));
      },

      deleteModel: (id) => {
        set((state) => ({
          models: state.models.filter((model) => model.id !== id),
        }));
      },

      getModel: (id) => {
        return get().models.find((model) => model.id === id);
      },

      getModelsByStatus: (status) => {
        return get().models.filter((model) => model.status === status);
      },

      clearModels: () => {
        set({ models: [] });
      },
    }),
    {
      name: 'ml-model-storage',
      partialize: (state) => ({
        models: state.models,
      }),
    }
  )
);

