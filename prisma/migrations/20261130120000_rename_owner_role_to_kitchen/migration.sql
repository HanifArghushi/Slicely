-- The staff portal is for kitchen staff, not the owner: rename the role value in place.
-- RENAME VALUE keeps every existing user row (and its password) and simply relabels it.
ALTER TYPE "UserRole" RENAME VALUE 'OWNER' TO 'KITCHEN';
