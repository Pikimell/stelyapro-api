import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  CeilingSolutionController,
  FaqItemController,
  PortfolioProjectController,
  TestimonialController,
} from './content.controller';
import { ContentPublicController } from './content.public.controller';
import {
  CeilingSolutionRepository,
  FaqItemRepository,
  PortfolioProjectRepository,
  TestimonialRepository,
} from './content.repository';
import {
  CeilingSolutionService,
  FaqItemService,
  PortfolioProjectService,
  TestimonialService,
} from './content.service';
import { CeilingSolution, CeilingSolutionSchema } from './schemas/ceiling-solution.schema';
import { FaqItem, FaqItemSchema } from './schemas/faq-item.schema';
import { PortfolioProject, PortfolioProjectSchema } from './schemas/portfolio-project.schema';
import { Testimonial, TestimonialSchema } from './schemas/testimonial.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CeilingSolution.name, schema: CeilingSolutionSchema },
      { name: PortfolioProject.name, schema: PortfolioProjectSchema },
      { name: Testimonial.name, schema: TestimonialSchema },
      { name: FaqItem.name, schema: FaqItemSchema },
    ]),
  ],
  controllers: [
    ContentPublicController,
    CeilingSolutionController,
    PortfolioProjectController,
    TestimonialController,
    FaqItemController,
  ],
  providers: [
    CeilingSolutionService,
    PortfolioProjectService,
    TestimonialService,
    FaqItemService,
    CeilingSolutionRepository,
    PortfolioProjectRepository,
    TestimonialRepository,
    FaqItemRepository,
  ],
  exports: [
    CeilingSolutionService,
    PortfolioProjectService,
    TestimonialService,
    FaqItemService,
    CeilingSolutionRepository,
    PortfolioProjectRepository,
    TestimonialRepository,
    FaqItemRepository,
  ],
})
export class ContentModule {}
