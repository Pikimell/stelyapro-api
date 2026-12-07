import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ApiListResponse } from '../../common/decorators/api-list-response.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import {
  CeilingSolutionService,
  FaqItemService,
  PortfolioProjectService,
  TestimonialService,
} from './content.service';
import {
  ListCeilingSolutionQueryDto,
  ListFaqItemQueryDto,
  ListPortfolioProjectQueryDto,
  ListTestimonialQueryDto,
} from './dto/content-query.dto';
import {
  CeilingSolutionResponseDto,
  FaqItemResponseDto,
  PortfolioProjectResponseDto,
  TestimonialResponseDto,
} from './dto/content-response.dto';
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

@ApiTags('content')
@ApiBearerAuth()
@Roles('admin', 'manager')
@Controller('api/v1/solutions')
export class CeilingSolutionController {
  constructor(private readonly service: CeilingSolutionService) {}
  @Get()
  @ApiOperation({
    summary: 'List solutions',
    description:
      'sortBy: createdAt, updatedAt, title, sortOrder, startingPrice. Filters: none. Stable id tie-breaker.',
  })
  @ApiListResponse(CeilingSolutionResponseDto)
  list(@Query() query: ListCeilingSolutionQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: CeilingSolutionResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @Post()
  @ApiCreatedResponse({ type: CeilingSolutionResponseDto })
  create(@Body() data: CreateCeilingSolutionDto) {
    return this.service.create(data);
  }
  @Patch(':id')
  @ApiOkResponse({ type: CeilingSolutionResponseDto })
  update(@Param('id') id: string, @Body() data: UpdateCeilingSolutionDto) {
    return this.service.update(id, data);
  }
}

@ApiTags('content')
@ApiBearerAuth()
@Roles('admin', 'manager')
@Controller('api/v1/portfolio')
export class PortfolioProjectController {
  constructor(private readonly service: PortfolioProjectService) {}
  @Get()
  @ApiOperation({
    summary: 'List portfolio',
    description:
      'sortBy: createdAt, updatedAt, title, areaM2, totalPrice. Filters: none. Stable id tie-breaker.',
  })
  @ApiListResponse(PortfolioProjectResponseDto)
  list(@Query() query: ListPortfolioProjectQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: PortfolioProjectResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @Post()
  @ApiCreatedResponse({ type: PortfolioProjectResponseDto })
  create(@Body() data: CreatePortfolioProjectDto) {
    return this.service.create(data);
  }
  @Patch(':id')
  @ApiOkResponse({ type: PortfolioProjectResponseDto })
  update(@Param('id') id: string, @Body() data: UpdatePortfolioProjectDto) {
    return this.service.update(id, data);
  }
}

@ApiTags('content')
@ApiBearerAuth()
@Roles('admin', 'manager')
@Controller('api/v1/testimonials')
export class TestimonialController {
  constructor(private readonly service: TestimonialService) {}
  @Get()
  @ApiOperation({
    summary: 'List testimonials',
    description:
      'sortBy: createdAt, updatedAt, rating, reviewedAt. Filters: none. Stable id tie-breaker.',
  })
  @ApiListResponse(TestimonialResponseDto)
  list(@Query() query: ListTestimonialQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: TestimonialResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @Post()
  @ApiCreatedResponse({ type: TestimonialResponseDto })
  create(@Body() data: CreateTestimonialDto) {
    return this.service.create(data);
  }
  @Patch(':id')
  @ApiOkResponse({ type: TestimonialResponseDto })
  update(@Param('id') id: string, @Body() data: UpdateTestimonialDto) {
    return this.service.update(id, data);
  }
}

@ApiTags('content')
@ApiBearerAuth()
@Roles('admin', 'manager')
@Controller('api/v1/faq')
export class FaqItemController {
  constructor(private readonly service: FaqItemService) {}
  @Get()
  @ApiOperation({
    summary: 'List faq',
    description:
      'sortBy: createdAt, updatedAt, sortOrder, question. Filters: none. Stable id tie-breaker.',
  })
  @ApiListResponse(FaqItemResponseDto)
  list(@Query() query: ListFaqItemQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: FaqItemResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @Post()
  @ApiCreatedResponse({ type: FaqItemResponseDto })
  create(@Body() data: CreateFaqItemDto) {
    return this.service.create(data);
  }
  @Patch(':id')
  @ApiOkResponse({ type: FaqItemResponseDto })
  update(@Param('id') id: string, @Body() data: UpdateFaqItemDto) {
    return this.service.update(id, data);
  }
}
