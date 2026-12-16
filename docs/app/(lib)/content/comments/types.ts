import { createMultipleTypes } from '@/functions/createTypes';
import { CommentThread, Comment, CommentComposer } from '@fairgarden/design/content/comments';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  CommentThread,
  Comment,
  CommentComposer,
});

export const TypesComments = types;
export const TypesCommentsAdditional = AdditionalTypes;
