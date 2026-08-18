CREATE OR REPLACE FUNCTION "planning"."prevent_finalized_education_plan_update"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.status = 'FINALIZED' THEN
    IF NEW.status <> 'FINALIZED'
      OR NEW.subject_group_name IS NULL
      OR btrim(NEW.subject_group_name) = ''
      OR NEW.signing_place IS NULL
      OR btrim(NEW.signing_place) = ''
      OR NEW.signing_date IS NULL
      OR (
        to_jsonb(NEW) - ARRAY[
          'subject_group_name',
          'signing_place',
          'signing_date',
          'updated_at'
        ]
      ) IS DISTINCT FROM (
        to_jsonb(OLD) - ARRAY[
          'subject_group_name',
          'signing_place',
          'signing_date',
          'updated_at'
        ]
      )
    THEN
      RAISE EXCEPTION 'FINALIZED education plan is immutable except administrative metadata';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;
