import axios from 'axios';
import { Product, ProductCategory, Restaurant } from '../types/product';

const API_BASE_URL = 'https://dix5cxhi5i.execute-api.ap-south-1.amazonaws.com/prod';

interface ImageUploadResponse {
  success: boolean;
  imageUrl: string;
  filename: string;
  message?: string;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
}

class InventoryService {
  // Image Upload
  async uploadImage(
    imageData: string,
    imageType: 'product' | 'category' | 'restaurant',
    fileExtension: string = 'jpg'
  ): Promise<ImageUploadResponse> {
    try {
      const response = await axios.post<ImageUploadResponse>(
        `${API_BASE_URL}/images/upload`,
        {
          imageData,
          imageType,
          fileExtension,
        }
      );
      return response.data;
    } catch (error: any) {
      console.error('Upload image error:', error);
      throw new Error(error.response?.data?.message || 'Failed to upload image');
    }
  }

  // Product CRUD
  async addProduct(productData: Partial<Product>): Promise<ApiResponse<Product>> {
    try {
      const response = await axios.post<ApiResponse<Product>>(
        `${API_BASE_URL}/products`,
        productData
      );
      return response.data;
    } catch (error: any) {
      console.error('Add product error:', error);
      throw new Error(error.response?.data?.message || 'Failed to add product');
    }
  }

  async updateProduct(productId: string, productData: Partial<Product>): Promise<ApiResponse<Product>> {
    try {
      const response = await axios.put<ApiResponse<Product>>(
        `${API_BASE_URL}/products/${productId}`,
        productData
      );
      return response.data;
    } catch (error: any) {
      console.error('Update product error:', error);
      throw new Error(error.response?.data?.message || 'Failed to update product');
    }
  }

  async deleteProduct(productId: string): Promise<ApiResponse<null>> {
    try {
      const response = await axios.delete<ApiResponse<null>>(
        `${API_BASE_URL}/products/${productId}`
      );
      return response.data;
    } catch (error: any) {
      console.error('Delete product error:', error);
      throw new Error(error.response?.data?.message || 'Failed to delete product');
    }
  }

  // Category CRUD
  async addCategory(categoryData: Partial<ProductCategory>): Promise<ApiResponse<ProductCategory>> {
    try {
      const response = await axios.post<ApiResponse<ProductCategory>>(
        `${API_BASE_URL}/categories`,
        categoryData
      );
      return response.data;
    } catch (error: any) {
      console.error('Add category error:', error);
      throw new Error(error.response?.data?.message || 'Failed to add category');
    }
  }

  async updateCategory(
    categoryId: string,
    categoryData: Partial<ProductCategory>
  ): Promise<ApiResponse<ProductCategory>> {
    try {
      const response = await axios.put<ApiResponse<ProductCategory>>(
        `${API_BASE_URL}/categories/${categoryId}`,
        categoryData
      );
      return response.data;
    } catch (error: any) {
      console.error('Update category error:', error);
      throw new Error(error.response?.data?.message || 'Failed to update category');
    }
  }

  async deleteCategory(categoryId: string): Promise<ApiResponse<null>> {
    try {
      const response = await axios.delete<ApiResponse<null>>(
        `${API_BASE_URL}/categories/${categoryId}`
      );
      return response.data;
    } catch (error: any) {
      console.error('Delete category error:', error);
      throw new Error(error.response?.data?.message || 'Failed to delete category');
    }
  }

  // Restaurant CRUD
  async addRestaurant(restaurantData: Partial<Restaurant>): Promise<ApiResponse<Restaurant>> {
    try {
      const response = await axios.post<ApiResponse<Restaurant>>(
        `${API_BASE_URL}/restaurants`,
        restaurantData
      );
      return response.data;
    } catch (error: any) {
      console.error('Add restaurant error:', error);
      throw new Error(error.response?.data?.message || 'Failed to add restaurant');
    }
  }

  async updateRestaurant(restaurantId: string, restaurantData: Partial<Restaurant>): Promise<ApiResponse<Restaurant>> {
    try {
      const response = await axios.put<ApiResponse<Restaurant>>(
        `${API_BASE_URL}/restaurants/${restaurantId}`,
        restaurantData
      );
      return response.data;
    } catch (error: any) {
      console.error('Update restaurant error:', error);
      throw new Error(error.response?.data?.message || 'Failed to update restaurant');
    }
  }

  async deleteRestaurant(restaurantId: string): Promise<ApiResponse<null>> {
    try {
      const response = await axios.delete<ApiResponse<null>>(
        `${API_BASE_URL}/restaurants/${restaurantId}`
      );
      return response.data;
    } catch (error: any) {
      console.error('Delete restaurant error:', error);
      throw new Error(error.response?.data?.message || 'Failed to delete restaurant');
    }
  }
}

export default new InventoryService();
