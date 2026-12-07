import { Injectable } from '@nestjs/common';
import { CatalogItemRepository } from '../catalog/catalog.repository';
@Injectable()
export class CalculationsRepository {
  constructor(readonly catalog: CatalogItemRepository) {}
}
