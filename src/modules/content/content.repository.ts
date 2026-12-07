import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ResourceRepository } from '../../common/persistence/resource.repository';
import { CeilingSolution } from './schemas/ceiling-solution.schema';
import { FaqItem } from './schemas/faq-item.schema';
import { PortfolioProject } from './schemas/portfolio-project.schema';
import { Testimonial } from './schemas/testimonial.schema';

@Injectable()
export class CeilingSolutionRepository extends ResourceRepository<CeilingSolution> {
  constructor(@InjectModel(CeilingSolution.name) model: Model<CeilingSolution>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'title', 'sortOrder', 'startingPrice'],
      search: ['title', 'description'],
      filters: [],
    });
  }
}

@Injectable()
export class PortfolioProjectRepository extends ResourceRepository<PortfolioProject> {
  constructor(@InjectModel(PortfolioProject.name) model: Model<PortfolioProject>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'title', 'areaM2', 'totalPrice'],
      search: ['title', 'description'],
      filters: [],
    });
  }
}

@Injectable()
export class TestimonialRepository extends ResourceRepository<Testimonial> {
  constructor(@InjectModel(Testimonial.name) model: Model<Testimonial>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'rating', 'reviewedAt'],
      search: ['authorName', 'text'],
      filters: [],
    });
  }
}

@Injectable()
export class FaqItemRepository extends ResourceRepository<FaqItem> {
  constructor(@InjectModel(FaqItem.name) model: Model<FaqItem>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'sortOrder', 'question'],
      search: ['question', 'answer'],
      filters: [],
    });
  }
}
