import { createMultipleTypes } from '@/functions/createTypes';
import { CommentThread, Comment, CommentComposer, CommentFields, forgetComment, keepUntilPosted } from '@fairgarden/design/content/comments';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  CommentThread,
  Comment,
  CommentComposer,
  CommentFields,
  keepUntilPosted,
  forgetComment,
});

export const TypesComments = types;
export const TypesCommentsAdditional = AdditionalTypes;
