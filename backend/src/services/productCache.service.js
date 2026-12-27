import cacheAsideRepository from "../repositories/cacheAside.repository.js";
import CacheAsideService from "./cacheAside.service.js";

class ProductCacheService {
  constructor() {
    this.cacheService = new CacheAsideService(100);
  }

  async getProduct(id) {
    return this.cacheService.get(
      `product:${id}`,
      () => cacheAsideRepository.findProductById(id)
    );
  }

  getStats() {
    return this.cacheService.getStats();
  }
}

export default new ProductCacheService();