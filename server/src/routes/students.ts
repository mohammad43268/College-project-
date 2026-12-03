import type { PostgrestError } from '@supabase/supabase-js';
import { Router } from 'express';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  createStudentSchema,
  normalizeRollNumber,
  rollNumberSchema,
  updateStudentSchema,
} from '../validation/studentSchema.js';

export const studentsRouter = Router();

function parseRollNumberParam(rawParam: string): string {
  const parsed = rollNumberSchema.safeParse(rawParam);
  if (!parsed.success) {
    throw new AppError(
      400,
      'INVALID_ROLL_NUMBER',
      parsed.error.issues[0]?.message ?? 'Invalid roll number format.',
    );
  }
  return parsed.data;
}

function throwMappedDatabaseError(
  error: PostgrestError,
  fallbackCode: string,
  rollNumber?: string,
): never {
  if (error.code === '23505' && rollNumber) {
    throw new AppError(
      409,
      'DUPLICATE_ROLL_NUMBER',
      `A dossier for roll number ${rollNumber} already exists. Switch to Lookup to view or edit it.`,
      { roll_number: rollNumber },
    );
  }
  if (error.code === '23514') {
    throw new AppError(400, 'VALIDATION_ERROR', 'Submitted data violated database field constraints.');
  }
  throw new AppError(500, fallbackCode, error.message);
}

studentsRouter.post('/', async (req, res, next) => {
  try {
    const payload = createStudentSchema.parse(req.body);
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from('students')
      .insert({
        roll_number: payload.roll_number,
        full_name: payload.full_name,
        email: payload.email,
        department: payload.department,
        semester: payload.semester,
        github_url: payload.github_url,
        portfolio_url: payload.portfolio_url,
        skills: payload.skills,
        bio_note: payload.bio_note,
      })
      .select('*')
      .single();

    if (error) {
      throwMappedDatabaseError(error, 'DATABASE_WRITE_FAILED', payload.roll_number);
    }

    res.status(201).json({
      data,
      message: `Student dossier created for ${data.roll_number}.`,
    });
  } catch (err) {
    next(err);
  }
});

studentsRouter.get('/:rollNumber', async (req, res, next) => {
  try {
    const rollNumber = parseRollNumberParam(req.params.rollNumber);
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from('students')
      .select('*')
      .eq('roll_number', rollNumber)
      .maybeSingle();

    if (error) {
      throwMappedDatabaseError(error, 'DATABASE_READ_FAILED', rollNumber);
    }

    if (!data) {
      throw new AppError(
        404,
        'STUDENT_NOT_FOUND',
        `No student dossier found for roll number ${rollNumber}.`,
        { roll_number: rollNumber },
      );
    }

    res.status(200).json({ data });
  } catch (err) {
    next(err);
  }
});

studentsRouter.put('/:rollNumber', async (req, res, next) => {
  try {
    const rollNumber = parseRollNumberParam(req.params.rollNumber);
    const parsedBody = updateStudentSchema.parse(req.body);

    if (
      typeof parsedBody.roll_number === 'string' &&
      parsedBody.roll_number.trim().length > 0 &&
      normalizeRollNumber(parsedBody.roll_number) !== rollNumber
    ) {
      throw new AppError(
        400,
        'ROLL_NUMBER_IMMUTABLE',
        `Roll number cannot be reassigned during update (expected ${rollNumber}).`,
        {
          roll_number: rollNumber,
          details: [{ field: 'roll_number', message: `Roll number must remain ${rollNumber}.` }],
        },
      );
    }

    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from('students')
      .update({
        full_name: parsedBody.full_name,
        email: parsedBody.email,
        department: parsedBody.department,
        semester: parsedBody.semester,
        github_url: parsedBody.github_url,
        portfolio_url: parsedBody.portfolio_url,
        skills: parsedBody.skills,
        bio_note: parsedBody.bio_note,
      })
      .eq('roll_number', rollNumber)
      .select('*')
      .maybeSingle();

    if (error) {
      throwMappedDatabaseError(error, 'DATABASE_UPDATE_FAILED', rollNumber);
    }

    if (!data) {
      throw new AppError(
        404,
        'STUDENT_NOT_FOUND',
        `Cannot update: no student dossier exists for roll number ${rollNumber}.`,
        { roll_number: rollNumber },
      );
    }

    res.status(200).json({
      data,
      message: `Student dossier updated for ${data.roll_number}.`,
    });
  } catch (err) {
    next(err);
  }
});
