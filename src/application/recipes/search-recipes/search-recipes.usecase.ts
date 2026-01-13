import { Injectable, Inject } from '@nestjs/common';
import type {
  RecipeRepositoryInterface,
  RecipeSearchFilters,
  RecipeSortOptions,
} from '../../../domain/repositories/recipe.repository.interface';
import type { UserRepositoryInterface } from '../../../domain/repositories/user.repository.interface';
import type { PokemonRepositoryInterface } from '../../../domain/repositories/pokemon.repository.interface';
import {
  RECIPE_REPOSITORY,
  USER_REPOSITORY,
  POKEMON_REPOSITORY,
} from '../../../domain/repositories/repository.tokens';
import { Recipe } from '../../../domain/entities/recipe.entity';
import { Pokemon } from '../../../domain/entities/pokemon.entity';
import { SearchRecipesDto } from './search-recipes.dto';

export type RecipeWithAuthor = Recipe & {
  authorNickname: string;
  pokemon: Pokemon;
};

@Injectable()
export class SearchRecipesUseCase {
  constructor(
    @Inject(RECIPE_REPOSITORY)
    private readonly recipeRepository: RecipeRepositoryInterface,
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryInterface,
    @Inject(POKEMON_REPOSITORY)
    private readonly pokemonRepository: PokemonRepositoryInterface,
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

    return this.enrichRecipesWithRelatedData(recipes);
  }

  private async enrichRecipesWithRelatedData(
    recipes: Recipe[],
  ): Promise<RecipeWithAuthor[]> {
    const uniqueAuthorIds = [...new Set(recipes.map((r) => r.authorId))];
    const uniquePokemonIds = [...new Set(recipes.map((r) => r.pokemonId))];

    const [usersMap, pokemonsMap] = await Promise.all([
      this.fetchUsersMap(uniqueAuthorIds),
      this.fetchPokemonsMap(uniquePokemonIds),
    ]);

    return recipes.map((recipe) => {
      const authorIdString = String(recipe.authorId);
      const user = usersMap.get(authorIdString);
      const authorNickname = user?.nickname ?? '';

      const pokemonIdString = String(recipe.pokemonId);
      const pokemon = pokemonsMap.get(pokemonIdString);
      if (!pokemon) {
        throw new Error(`Pokemon with id ${recipe.pokemonId} not found`);
      }

      return {
        ...recipe,
        authorNickname,
        pokemon,
      };
    });
  }

  private async fetchUsersMap(
    authorIds: string[],
  ): Promise<Map<string, { nickname: string }>> {
    const usersMap = new Map<string, { nickname: string }>();

    await Promise.all(
      authorIds.map(async (authorId) => {
        const user = await this.userRepository.findByIdentityId(authorId);
        if (user) {
          const authorIdString = String(authorId);
          usersMap.set(authorIdString, { nickname: user.nickname });
        }
      }),
    );

    return usersMap;
  }

  private async fetchPokemonsMap(
    pokemonIds: string[],
  ): Promise<Map<string, Pokemon>> {
    const pokemonsMap = new Map<string, Pokemon>();

    if (pokemonIds.length === 0) {
      return pokemonsMap;
    }

    const pokemons = await this.pokemonRepository.findByIds(pokemonIds);

    pokemons.forEach((pokemon) => {
      const pokemonIdString = String(pokemon._id);
      pokemonsMap.set(pokemonIdString, pokemon);
    });

    return pokemonsMap;
  }
}
