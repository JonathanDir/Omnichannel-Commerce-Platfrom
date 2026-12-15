CREATE OR REPLACE FUNCTION "reject_stock_movement_mutation"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'StockMovement is append-only; record a compensating movement instead.';
END;
$$;

CREATE TRIGGER "StockMovement_append_only"
BEFORE UPDATE OR DELETE ON "StockMovement"
FOR EACH ROW
EXECUTE FUNCTION "reject_stock_movement_mutation"();
