-- NEVO-online 2025/9.0 (RIVM) as a food source. source_id holds the NEVO code.
-- The rows themselves are loaded with scripts/nevo-to-sql.py (the dataset is not redistributed in this repo).
alter type public.food_source add value if not exists 'nevo';
