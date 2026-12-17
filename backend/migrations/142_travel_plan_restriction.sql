BEGIN;

-- =====================================================
-- TRAVEL PLAN AREA BRANCH RESTRICTION
-- =====================================================

-- Track branch counts and restriction activation dates.

CREATE TABLE IF NOT EXISTS public.travel_plan_area_branch_rules (
    area VARCHAR(100) PRIMARY KEY,
    branch_count INTEGER NOT NULL DEFAULT 0,
    restriction_started_at TIMESTAMP NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- INITIALIZE EXISTING AREA BRANCH COUNTS
-- =====================================================

INSERT INTO public.travel_plan_area_branch_rules (
    area,
    branch_count,
    restriction_started_at,
    updated_at
)
SELECT
    TRIM(area),
    COUNT(*)::INTEGER,
    CASE
        WHEN COUNT(*) >= 2
        THEN NOW() AT TIME ZONE 'Asia/Manila'
        ELSE NULL
    END,
    NOW() AT TIME ZONE 'Asia/Manila'
FROM public.branches
WHERE area IS NOT NULL
  AND TRIM(area) <> ''
GROUP BY TRIM(area)
ON CONFLICT (area) DO NOTHING;

-- =====================================================
-- AUTOMATIC BRANCH COUNT SYNCHRONIZATION
-- =====================================================

CREATE OR REPLACE FUNCTION public.sync_travel_plan_area_branch_rules()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    affected_area TEXT;
    affected_areas TEXT[] := ARRAY[]::TEXT[];
    current_count INTEGER;
    previous_count INTEGER;
BEGIN

    -- Identify affected areas.

    IF TG_OP = 'INSERT' THEN

        affected_areas := ARRAY[NEW.area];

    ELSIF TG_OP = 'DELETE' THEN

        affected_areas := ARRAY[OLD.area];

    ELSIF TG_OP = 'UPDATE' THEN

        affected_areas := ARRAY[OLD.area, NEW.area];

    END IF;

    -- Synchronize affected areas.

    FOREACH affected_area IN ARRAY affected_areas
    LOOP

        affected_area := TRIM(
            COALESCE(affected_area, '')
        );

        IF affected_area = '' THEN
            CONTINUE;
        END IF;

        SELECT COUNT(*)::INTEGER
        INTO current_count
        FROM public.branches
        WHERE LOWER(TRIM(area)) =
              LOWER(affected_area);

        SELECT branch_count
        INTO previous_count
        FROM public.travel_plan_area_branch_rules
        WHERE LOWER(TRIM(area)) =
              LOWER(affected_area)
        LIMIT 1;

        IF previous_count IS NULL THEN

            INSERT INTO public.travel_plan_area_branch_rules (
                area,
                branch_count,
                restriction_started_at,
                updated_at
            )
            VALUES (
                affected_area,
                current_count,
                CASE
                    WHEN current_count >= 2
                    THEN NOW() AT TIME ZONE 'Asia/Manila'
                    ELSE NULL
                END,
                NOW() AT TIME ZONE 'Asia/Manila'
            );

        ELSE

            UPDATE public.travel_plan_area_branch_rules
            SET
                branch_count = current_count,

                restriction_started_at =
                    CASE
                        WHEN current_count <= 1
                        THEN NULL

                        WHEN previous_count <= 1
                             AND current_count >= 2
                        THEN NOW() AT TIME ZONE 'Asia/Manila'

                        ELSE restriction_started_at
                    END,

                updated_at =
                    NOW() AT TIME ZONE 'Asia/Manila'

            WHERE LOWER(TRIM(area)) =
                  LOWER(affected_area);

        END IF;

    END LOOP;

    RETURN NULL;
END;
$$;

-- =====================================================
-- CREATE AUTOMATIC BRANCH CHANGE TRIGGER
-- =====================================================

DROP TRIGGER IF EXISTS
    trg_sync_travel_plan_area_branch_rules
ON public.branches;

CREATE TRIGGER trg_sync_travel_plan_area_branch_rules
AFTER INSERT OR UPDATE OF area OR DELETE
ON public.branches
FOR EACH ROW
EXECUTE FUNCTION public.sync_travel_plan_area_branch_rules();

CREATE TABLE IF NOT EXISTS public.bonus_annual_settings (
    staff_id INTEGER NOT NULL
        REFERENCES public.staff(id) ON DELETE CASCADE,

    computation_year INTEGER NOT NULL,

    month_15_percentage NUMERIC(5, 2)
        NOT NULL DEFAULT 100.00,

    updated_by INTEGER,

    created_at TIMESTAMP WITH TIME ZONE
        NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMP WITH TIME ZONE
        NOT NULL DEFAULT NOW(),

    PRIMARY KEY (staff_id, computation_year),

    CONSTRAINT bonus_annual_percentage_check
        CHECK (
            month_15_percentage >= 0
            AND month_15_percentage <= 100
        ),

    CONSTRAINT bonus_annual_year_check
        CHECK (
            computation_year BETWEEN 2000 AND 2100
        )
);

ALTER TABLE public.bonus_annual_settings
DROP CONSTRAINT IF EXISTS bonus_annual_percentage_check;

ALTER TABLE public.bonus_annual_settings
ADD CONSTRAINT bonus_annual_percentage_check
CHECK (
    month_15_percentage >= 0
    AND month_15_percentage <= 200
);

CREATE TABLE IF NOT EXISTS public.bonus_release_schedules (
    id BIGSERIAL PRIMARY KEY,

    year INTEGER NOT NULL,

    bonus_type VARCHAR(20) NOT NULL,

    show_from DATE,
    show_until DATE,

    created_by TEXT,
    updated_by TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT bonus_release_schedule_unique
        UNIQUE (year, bonus_type),

    CONSTRAINT bonus_release_type_check
        CHECK (
            bonus_type IN (
                'bonus',
                'month_13',
                'month_14',
                'month_15'
            )
        ),

    CONSTRAINT bonus_release_date_check
        CHECK (
            (show_from IS NULL AND show_until IS NULL)
            OR
            (
                show_from IS NOT NULL
                AND show_until IS NOT NULL
                AND show_until >= show_from
            )
        )
);

COMMIT;