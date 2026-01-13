import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';
import { RecipeCategory } from '../../../domain/entities/recipe.entity';

export const searchRecipesQuerySchema = z.object({
  sortBy: z
    .enum(['most-upvotes', 'least-upvotes'])
    .optional()
    .default('most-upvotes'),
  pokemonIds: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((val) => {
      if (!val) return undefined;
      if (Array.isArray(val)) return val;
      return val
        .split(',')
        .map((id) => id.trim())
        .filter((id) => id.length > 0);
    })
    .pipe(z.array(z.string()).optional()),
  seasoningItemIds: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((val) => {
      if (!val) return undefined;
      if (Array.isArray(val)) return val;
      return val
        .split(',')
        .map((id) => id.trim())
        .filter((id) => id.length > 0);
    })
    .pipe(z.array(z.string()).optional()),
  category: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((val) => {
      if (!val) return undefined;
      if (Array.isArray(val)) return val;
      return val
        .split(',')
        .map((cat) => cat.trim())
        .filter((cat) => cat.length > 0);
    })
    .pipe(z.array(z.enum(RecipeCategory)).optional()),
  page: z
    .union([z.string(), z.number()])
    .optional()
    .default('1')
    .transform((val) => {
      const pageNum = typeof val === 'string' ? parseInt(val, 10) : val;
      return Math.max(1, pageNum || 1);
    })
    .pipe(z.number().int().positive()),
  limit: z
    .union([z.string(), z.number()])
    .optional()
    .default('10')
    .transform((val) => {
      if (!val) return 10;
      const limitNum = typeof val === 'string' ? parseInt(val, 10) : val;
      return isNaN(limitNum) ? 10 : limitNum;
    })
    .pipe(z.number().int().min(1).max(50)),
});

export class SearchRecipesDto extends createZodDto(searchRecipesQuerySchema) {}
