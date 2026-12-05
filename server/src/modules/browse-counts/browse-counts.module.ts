import { Module } from '@nestjs/common';

import { CommonModule } from '../../common/common.module';
import { AnnotationModule } from '../annotation/annotation.module';
import { AuthorsModule } from '../authors/authors.module';
import { EntityManagerModule } from '../entity-manager/entity-manager.module';
import { SeriesModule } from '../series/series.module';
import { TaxonomyModule } from '../taxonomy/taxonomy.module';
import { BrowseCountsController } from './browse-counts.controller';
import { BrowseCountsService } from './browse-counts.service';

@Module({
  imports: [AuthorsModule, SeriesModule, AnnotationModule, TaxonomyModule, EntityManagerModule, CommonModule],
  controllers: [BrowseCountsController],
  providers: [BrowseCountsService],
  exports: [BrowseCountsService],
})
export class BrowseCountsModule {}
