import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiListResponse } from '../../common/decorators/api-list-response.decorator';
import { Public } from '../../common/decorators/roles.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import {
  CeilingSolutionRepository,
  FaqItemRepository,
  PortfolioProjectRepository,
  TestimonialRepository,
} from './content.repository';
import {
  CeilingSolutionResponseDto,
  FaqItemResponseDto,
  PortfolioProjectResponseDto,
  TestimonialResponseDto,
} from './dto/content-response.dto';
@Public()
@ApiTags('public')
@Controller('api/v1/public')
export class ContentPublicController {
  constructor(
    private readonly solutions: CeilingSolutionRepository,
    private readonly portfolio: PortfolioProjectRepository,
    private readonly testimonials: TestimonialRepository,
    private readonly faq: FaqItemRepository,
  ) {}
  @ApiListResponse(CeilingSolutionResponseDto)
  @Get('solutions')
  @ApiOperation({
    description: 'Published only. sortBy: createdAt, updatedAt, title, sortOrder, startingPrice.',
  })
  listSolutions(@Query() query: PaginationQueryDto) {
    return this.solutions.list(query, { isPublished: true });
  }
  @ApiListResponse(PortfolioProjectResponseDto)
  @Get('portfolio')
  @ApiOperation({
    description: 'Published only. sortBy: createdAt, updatedAt, title, areaM2, totalPrice.',
  })
  listPortfolio(@Query() query: PaginationQueryDto) {
    return this.portfolio.list(query, { isPublished: true });
  }
  @ApiListResponse(TestimonialResponseDto)
  @Get('testimonials')
  @ApiOperation({
    description: 'Published only. sortBy: createdAt, updatedAt, rating, reviewedAt.',
  })
  listTestimonials(@Query() query: PaginationQueryDto) {
    return this.testimonials.list(query, { isPublished: true });
  }
  @ApiListResponse(FaqItemResponseDto)
  @Get('faq')
  @ApiOperation({
    description: 'Published only. sortBy: createdAt, updatedAt, sortOrder, question.',
  })
  listFaq(@Query() query: PaginationQueryDto) {
    return this.faq.list(query, { isPublished: true });
  }
}
