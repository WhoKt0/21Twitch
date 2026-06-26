import type { PublicGameStateDto, VoteStateDto, AppSettingsDto } from '../types/index.js';

export interface GameSnapshotDto {
  gameState: PublicGameStateDto;
  voteState: VoteStateDto;
  settings: AppSettingsDto;
}

export type ApiErrorCode =
  | 'INVALID_INPUT'
  | 'INVALID_PHASE'
  | 'ROUND_ALREADY_ACTIVE'
  | 'VOTE_NOT_ACTIVE'
  | 'ADMIN_OVERRIDE_REQUIRED'
  | 'INTERNAL_ERROR';

export interface ApiErrorBody {
  ok: false;
  error: {
    code: ApiErrorCode;
    message: string;
  };
}

export interface ApiSuccessBody<T> {
  ok: true;
  data: T;
}

export type ApiResponse<T> = ApiSuccessBody<T> | ApiErrorBody;
