import { IslamicQuestionRecord } from '../types/islamicDb';
import { BATCH_1_QUESTIONS } from './batches/batch1';
import { BATCH_2_QUESTIONS } from './batches/batch2';
import { BATCH_3_QUESTIONS } from './batches/batch3';
import { BATCH_4_QUESTIONS } from './batches/batch4';
import { BATCH_5_QUESTIONS } from './batches/batch5';
import { BATCH_6_QUESTIONS } from './batches/batch6';
import { BATCH_7_QUESTIONS } from './batches/batch7';
import { BATCH_8_QUESTIONS } from './batches/batch8';
import { BATCH_9_QUESTIONS } from './batches/batch9';
import { BATCH_10_QUESTIONS } from './batches/batch10';
import { BATCH_11_QUESTIONS } from './batches/batch11';
import { BATCH_12_QUESTIONS } from './batches/batch12';
import { BATCH_13_QUESTIONS } from './batches/batch13';
import { BATCH_14_QUESTIONS } from './batches/batch14';

export const INITIAL_MASTER_QUESTIONS: IslamicQuestionRecord[] = [
  ...BATCH_1_QUESTIONS,
  ...BATCH_2_QUESTIONS,
  ...BATCH_3_QUESTIONS,
  ...BATCH_4_QUESTIONS,
  ...BATCH_5_QUESTIONS,
  ...BATCH_6_QUESTIONS,
  ...BATCH_7_QUESTIONS,
  ...BATCH_8_QUESTIONS,
  ...BATCH_9_QUESTIONS,
  ...BATCH_10_QUESTIONS,
  ...BATCH_11_QUESTIONS,
  ...BATCH_12_QUESTIONS,
  ...BATCH_13_QUESTIONS,
  ...BATCH_14_QUESTIONS,
];
