import { BadRequestException, Injectable } from '@nestjs/common';
import { ResourceQueryDto } from '../../common/dto/pagination-query.dto';
import { ReferenceService } from '../../infrastructure/database/reference.service';
import {
  CeilingSolutionRepository,
  FaqItemRepository,
  PortfolioProjectRepository,
  TestimonialRepository,
} from './content.repository';
import {
  CreateCeilingSolutionDto,
  CreateFaqItemDto,
  CreatePortfolioProjectDto,
  CreateTestimonialDto,
  UpdateCeilingSolutionDto,
  UpdateFaqItemDto,
  UpdatePortfolioProjectDto,
  UpdateTestimonialDto,
} from './dto/content.dto';

@Injectable()
export class CeilingSolutionService {
  constructor(
    readonly repository: CeilingSolutionRepository,
    protected readonly references: ReferenceService,
  ) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  async create(data: CreateCeilingSolutionDto) {
    await this.references.check(data, {});
    return this.repository.create(data);
  }
  async update(id: string, data: UpdateCeilingSolutionDto) {
    await this.references.check(data, {});
    return this.repository.update(id, data);
  }
}

@Injectable()
export class PortfolioProjectService {
  constructor(
    readonly repository: PortfolioProjectRepository,
    protected readonly references: ReferenceService,
  ) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  async create(data: CreatePortfolioProjectDto) {
    if ((data.media ?? []).filter((item) => item.isCover).length > 1)
      throw new BadRequestException('Only one cover image is allowed');
    const seen = new Set<string>();
    for (const item of data.media ?? []) {
      if (seen.has(item.mediaFileId)) throw new BadRequestException('Duplicate media reference');
      seen.add(item.mediaFileId);
      await this.references.check(item, { mediaFileId: 'MediaFile' });
    }

    await this.references.check(data, {});
    return this.repository.create(data);
  }
  async update(id: string, data: UpdatePortfolioProjectDto) {
    if ((data.media ?? []).filter((item) => item.isCover).length > 1)
      throw new BadRequestException('Only one cover image is allowed');
    const seen = new Set<string>();
    for (const item of data.media ?? []) {
      if (seen.has(item.mediaFileId)) throw new BadRequestException('Duplicate media reference');
      seen.add(item.mediaFileId);
      await this.references.check(item, { mediaFileId: 'MediaFile' });
    }

    await this.references.check(data, {});
    return this.repository.update(id, data);
  }
}

@Injectable()
export class TestimonialService {
  constructor(
    readonly repository: TestimonialRepository,
    protected readonly references: ReferenceService,
  ) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  async create(data: CreateTestimonialDto) {
    await this.references.check(data, {});
    return this.repository.create(data);
  }
  async update(id: string, data: UpdateTestimonialDto) {
    await this.references.check(data, {});
    return this.repository.update(id, data);
  }
}

@Injectable()
export class FaqItemService {
  constructor(
    readonly repository: FaqItemRepository,
    protected readonly references: ReferenceService,
  ) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  async create(data: CreateFaqItemDto) {
    await this.references.check(data, {});
    return this.repository.create(data);
  }
  async update(id: string, data: UpdateFaqItemDto) {
    await this.references.check(data, {});
    return this.repository.update(id, data);
  }
}
