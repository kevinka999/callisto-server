import { Injectable, Inject } from '@nestjs/common';
import type {
  RecipeRepositoryInterface,
  RecipeSearchFilters,
  RecipeSortOptions,
} from '../../../domain/repositories/recipe.repository.interface';
import type { UserRepositoryInterface } from '../../../domain/repositories/user.repository.interface';
import {
  RECIPE_REPOSITORY,
  USER_REPOSITORY,
} from '../../../domain/repositories/repository.tokens';
import { Recipe } from '../../../domain/entities/recipe.entity';
import { SearchRecipesDto } from './search-recipes.dto';

export type RecipeWithAuthor = Recipe & { authorNickname: string };

@Injectable()
export class SearchRecipesUseCase {
  constructor(
    @Inject(RECIPE_REPOSITORY)
    private readonly recipeRepository: RecipeRepositoryInterface,
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryInterface,
  ) {}

  async execute(dto: SearchRecipesDto): Promise<RecipeWithAuthor[]> {
    const filters: RecipeSearchFilters = {};

    if (dto.pokemonIds && dto.pokemonIds.length > 0) {
      filters.pokemonIds = dto.pokemonIds;
    }

    if (dto.seasoningItemIds && dto.seasoningItemIds.length > 0) {
      filters.seasoningItemIds = dto.seasoningItemIds;
    }

    const sortBy = dto.sortBy;
    const sort: RecipeSortOptions = {
      upvoteCount: sortBy === 'most-upvotes' ? -1 : 1,
    };

    const limit = dto.limit ?? 10;
    const page = dto.page ?? 1;
    const skip = (page - 1) * limit;

    const recipes = await this.recipeRepository.search(
      filters,
      sort,
      limit,
      skip,
    );

    const recipesWithAuthors = await Promise.all(
      recipes.map(async (recipe) => {
        const user = await this.userRepository.findByIdentityId(
          recipe.authorId,
        );
        const authorNickname = user?.nickname ?? '';

        return {
          ...recipe,
          authorNickname,
        };
      }),
    );

    return recipesWithAuthors;
  }
}
