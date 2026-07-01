/**
 * NestJS Dependency Injection tokens used across the application.
 *
 * Using typed constants prevents magic-string errors and enables
 * safe refactoring when provider identifiers change.
 */

export const IMAGE_STORAGE_TOKEN = Symbol('IMAGE_STORAGE_TOKEN');
export type IMAGE_STORAGE_TOKEN = typeof IMAGE_STORAGE_TOKEN;
