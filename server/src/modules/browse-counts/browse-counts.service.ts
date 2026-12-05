import { Injectable } from '@nestjs/common';

import { type BrowseCounts, Permission } from '@bookorbit/types';
import { StatsCache } from '../../common/cache/stats-cache';
import { hiddenLibrariesCacheKey } from '../../common/library-visibility/library-visibility';
import { PermissionService } from '../../common/services/permission.service';
import { principalCacheKey, type RequestUser } from '../../common/types/request-user';
import { AnnotationHubService } from '../annotation/annotation-hub.service';
import { AuthorsService } from '../authors/authors.service';
import { EntityManagerService } from '../entity-manager/entity-manager.service';
import { SeriesService } from '../series/series.service';
import { TaxonomyService } from '../taxonomy/taxonomy.service';

const BROWSE_COUNTS_TTL_MS = 60_000;
const BROWSE_COUNTS_CACHE_MAX_ENTRIES = 200;

/**
 * Feeds the sidebar Browse badges. Every shell mount asks for every total at once,
 * so they are fanned out in parallel and cached per user to keep them off the hot path.
 */
@Injectable()
export class BrowseCountsService {
  private readonly cache = new StatsCache({ ttlMs: BROWSE_COUNTS_TTL_MS, maxEntries: BROWSE_COUNTS_CACHE_MAX_ENTRIES });

  constructor(
    private readonly authorsService: AuthorsService,
    private readonly seriesService: SeriesService,
    private readonly annotationHubService: AnnotationHubService,
    private readonly taxonomyService: TaxonomyService,
    private readonly entityManagerService: EntityManagerService,
    private readonly permissionService: PermissionService,
  ) {}

  async getCounts(user: RequestUser): Promise<BrowseCounts> {
    const key = `browse-counts:${hiddenLibrariesCacheKey(user, 'series')}`;
    return this.cache.get(String(user.id), principalCacheKey(user, key), async () => {
      // Fork: the Publishers page needs the metadata permission, so only people who can open it get its total.
      const canBrowsePublishers = this.permissionService.userHas(user, Permission.LibraryEditMetadata);
      const [authors, series, annotations, genres, publishers] = await Promise.all([
        this.authorsService.countAll(user),
        this.seriesService.countAll(user),
        this.annotationHubService.countActive(user),
        this.taxonomyService.countVisible('genre', user),
        canBrowsePublishers ? this.entityManagerService.countPublishers(user) : undefined,
      ]);
      return publishers === undefined ? { authors, series, annotations, genres } : { authors, series, annotations, genres, publishers };
    });
  }
}
