import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/roles.decorator';
import { objectId } from '../../common/persistence/resource.repository';
import { PortfolioProjectRepository } from '../content/content.repository';
import { MediaFileService } from './media.service';
@Public()
@ApiTags('public')
@Controller('api/v1/public/media')
export class MediaPublicController {
  constructor(
    private readonly files: MediaFileService,
    private readonly portfolio: PortfolioProjectRepository,
  ) {}
  @Get(':id/download') async download(@Param('id') id: string) {
    if (
      !(await this.portfolio.model.exists({ isPublished: true, 'media.mediaFileId': objectId(id) }))
    )
      throw new NotFoundException();
    return this.files.download(id);
  }
}
