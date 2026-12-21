-- Project colours are stored as OKLCH: `oklch(L C H)`.
--
-- 1. project_colour_oklch() turns a hex colour into OKLCH. The eight swatches map to the exact strings
--    the app's colour picker uses (PROJECT_COLORS), so a saved swatch still shows as selected. Any
--    other hex is converted with the OKLab formulas. OKLCH and anything else pass through unchanged.
-- 2. A trigger applies it on every insert and colour change, which also covers the demo seed's hex.
-- 3. Colours already saved as hex are converted once. A colour-only update records no project
--    history and doesn't touch updated_at.

begin;

create or replace function public.project_colour_oklch(p_colour text)
returns text
language plpgsql
immutable
set search_path = public
as $$
declare
    v_hex text := lower(btrim(coalesce(p_colour, '')));
    v_rgb double precision[];
    v_lin double precision[] := '{}';
    v_channel double precision;
    l double precision;
    m double precision;
    s double precision;
    v_l double precision;
    v_a double precision;
    v_b double precision;
    v_c double precision;
    v_h double precision;
begin
    if v_hex !~ '^#([0-9a-f]{3}|[0-9a-f]{6})$' then
        return p_colour;
    end if;

    if length(v_hex) = 4 then
        v_hex := '#' || repeat(substr(v_hex, 2, 1), 2) || repeat(substr(v_hex, 3, 1), 2) || repeat(substr(v_hex, 4, 1), 2);
    end if;

    -- The picker's swatches, exactly as lib/colour.ts writes them
    case v_hex
        when '#2f6b55' then return 'oklch(0.4811 0.0726 167)';
        when '#2b6e72' then return 'oklch(0.498 0.067 200.7)';
        when '#3e5f8a' then return 'oklch(0.48 0.08 255.5)';
        when '#545a92' then return 'oklch(0.488 0.09 278)';
        when '#6e4f86' then return 'oklch(0.483 0.093 309)';
        when '#5c6b2e' then return 'oklch(0.501 0.087 121)';
        when '#7a6a35' then return 'oklch(0.528 0.075 93)';
        when '#4a5552' then return 'oklch(0.439 0.015 177)';
        else null;
    end case;

    v_rgb := array[
        ('x' || substr(v_hex, 2, 2))::bit(8)::int / 255.0,
        ('x' || substr(v_hex, 4, 2))::bit(8)::int / 255.0,
        ('x' || substr(v_hex, 6, 2))::bit(8)::int / 255.0
    ];
    foreach v_channel in array v_rgb loop
        v_lin := v_lin || case when v_channel <= 0.04045 then v_channel / 12.92 else power((v_channel + 0.055) / 1.055, 2.4) end;
    end loop;

    l := cbrt(0.4122214708 * v_lin[1] + 0.5363325363 * v_lin[2] + 0.0514459929 * v_lin[3]);
    m := cbrt(0.2119034982 * v_lin[1] + 0.6806995451 * v_lin[2] + 0.1073969566 * v_lin[3]);
    s := cbrt(0.0883024619 * v_lin[1] + 0.2817188376 * v_lin[2] + 0.6299787005 * v_lin[3]);

    v_l := 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
    v_a := 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    v_b := 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    v_c := sqrt(v_a * v_a + v_b * v_b);
    v_h := case when v_c < 0.0001 then 0 else atan2d(v_b, v_a) end;
    if v_h < 0 then
        v_h := v_h + 360;
    end if;
    if v_c < 0.0001 then
        v_c := 0;
    end if;

    -- trim_scale drops trailing zeros, so the result reads like the app's own values
    return format('oklch(%s %s %s)',
        trim_scale(round(v_l::numeric, 4)),
        trim_scale(round(v_c::numeric, 4)),
        trim_scale(round(v_h::numeric, 2)));
end;
$$;

create or replace function public.projects_colour_oklch()
returns trigger
language plpgsql
set search_path = public
as $$
begin
    new.color := public.project_colour_oklch(new.color);
    return new;
end;
$$;

drop trigger if exists projects_colour_oklch_trigger on public.projects;
create trigger projects_colour_oklch_trigger
    before insert or update of color on public.projects
    for each row execute function public.projects_colour_oklch();

update public.projects
set color = public.project_colour_oklch(color)
where color ~* '^#([0-9a-f]{3}|[0-9a-f]{6})$';

commit;
