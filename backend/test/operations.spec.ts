import { TrimOperation } from '../src/operations/trim.operation';
import { FilterOperation } from '../src/operations/filter.operation';
import { DeduplicateOperation } from '../src/operations/deduplicate.operation';
import { SortOperation } from '../src/operations/sort.operation';
import { RenameColumnOperation } from '../src/operations/rename-column.operation';
import { DeleteColumnOperation } from '../src/operations/delete-column.operation';

describe('Deterministic Operations — 18 Unit Tests (TEST-01)', () => {
  describe('TrimOperation (UT-TRIM-1..3)', () => {
    const op = new TrimOperation();

    it('UT-TRIM-1: removes leading and trailing spaces', () => {
      const rows = [{ name: '  أحمد  ' }, { name: '   Ali' }];
      const res = op.execute({ type: 'trim', column: 'name' }, ['name'], rows);
      expect(res.rows).toEqual([{ name: 'أحمد' }, { name: 'Ali' }]);
      expect(res.modifiedValues).toBe(2);
    });

    it('UT-TRIM-2: preserves internal spaces', () => {
      const rows = [{ name: '  سارة   محمد  ' }];
      const res = op.execute({ type: 'trim', column: 'name' }, ['name'], rows);
      expect(res.rows).toEqual([{ name: 'سارة   محمد' }]);
      expect(res.modifiedValues).toBe(1);
    });

    it('UT-TRIM-3: handles empty and missing values safely', () => {
      const rows = [{ name: '' }, { name: '   ' }, {} as Record<string, string>];
      const res = op.execute({ type: 'trim', column: 'name' }, ['name'], rows);
      expect(res.rows).toEqual([{ name: '' }, { name: '' }, { name: '' }]);
      expect(res.modifiedValues).toBe(1);
    });
  });

  describe('FilterOperation (UT-FILT-1..3)', () => {
    const op = new FilterOperation();

    it('UT-FILT-1: filters by text equality (keep and exclude)', () => {
      const rows = [
        { status: 'مكتمل' },
        { status: 'ملغى' },
        { status: 'مكتمل' },
      ];
      const kept = op.execute(
        { type: 'keep', column: 'status', value: 'مكتمل' },
        ['status'],
        rows,
      );
      expect(kept.rows).toHaveLength(2);
      expect(kept.excludedRows).toBe(1);

      const excluded = op.execute(
        { type: 'exclude', column: 'status', value: 'ملغى' },
        ['status'],
        rows,
      );
      expect(excluded.rows).toHaveLength(2);
      expect(excluded.excludedRows).toBe(1);
    });

    it('UT-FILT-2: filters by numeric comparison and flags incompatible values', () => {
      const rows = [{ amount: '50' }, { amount: '120' }, { amount: '200' }];
      const res = op.execute(
        { type: 'keep', column: 'amount', operator: 'gte', value: 120 },
        ['amount'],
        rows,
      );
      expect(res.rows).toEqual([{ amount: '120' }, { amount: '200' }]);
      expect(res.excludedRows).toBe(1);

      const invalid = op.validate(
        { type: 'keep', column: 'amount', operator: 'gt', value: 10 },
        ['amount'],
        [{ amount: 'abc' }],
      );
      expect(invalid?.code).toBe('INCOMPATIBLE_VALUE_TYPE');
    });

    it('UT-FILT-3: detects when all rows are filtered out', () => {
      const rows = [{ status: 'ملغى' }, { status: 'ملغى' }];
      const res = op.execute(
        { type: 'exclude', column: 'status', value: 'ملغى' },
        ['status'],
        rows,
      );
      expect(res.rows).toHaveLength(0);
      expect(res.excludedRows).toBe(2);
    });
  });

  describe('DeduplicateOperation (UT-DEDUP-1..3)', () => {
    const op = new DeduplicateOperation();

    it('UT-DEDUP-1: keeps first occurrence', () => {
      const rows = [
        { id: '1', note: 'first' },
        { id: '1', note: 'second' },
        { id: '2', note: 'only' },
      ];
      const res = op.execute(
        { type: 'deduplicate', column: 'id', keep: 'first' },
        ['id', 'note'],
        rows,
      );
      expect(res.rows).toEqual([
        { id: '1', note: 'first' },
        { id: '2', note: 'only' },
      ]);
      expect(res.excludedRows).toBe(1);
    });

    it('UT-DEDUP-2: keeps last occurrence', () => {
      const rows = [
        { id: '1', note: 'first' },
        { id: '2', note: 'only' },
        { id: '1', note: 'last' },
      ];
      const res = op.execute(
        { type: 'deduplicate', column: 'id', keep: 'last' },
        ['id', 'note'],
        rows,
      );
      expect(res.rows).toEqual([
        { id: '2', note: 'only' },
        { id: '1', note: 'last' },
      ]);
      expect(res.excludedRows).toBe(1);
    });

    it('UT-DEDUP-3: ignores empty values in comparison column', () => {
      const rows = [
        { id: '', note: 'empty-1' },
        { id: '   ', note: 'empty-2' },
        { id: '1', note: 'a' },
        { id: '1', note: 'b' },
      ];
      const res = op.execute(
        { type: 'deduplicate', column: 'id', keep: 'first' },
        ['id', 'note'],
        rows,
      );
      expect(res.rows).toHaveLength(3);
      expect(res.excludedRows).toBe(1);
    });
  });

  describe('SortOperation (UT-SORT-1..3)', () => {
    const op = new SortOperation();

    it('UT-SORT-1: sorts text ascending and descending', () => {
      const rows = [{ city: 'Riyadh' }, { city: 'Cairo' }, { city: 'Amman' }];
      const asc = op.execute(
        { type: 'sort_text', column: 'city', order: 'asc' },
        ['city'],
        rows,
      );
      expect(asc.rows.map((r) => r.city)).toEqual(['Amman', 'Cairo', 'Riyadh']);

      const desc = op.execute(
        { type: 'sort_text', column: 'city', order: 'desc' },
        ['city'],
        rows,
      );
      expect(desc.rows.map((r) => r.city)).toEqual(['Riyadh', 'Cairo', 'Amman']);
    });

    it('UT-SORT-2: sorts numeric values properly (not lexicographically)', () => {
      const rows = [{ amount: '9' }, { amount: '100' }, { amount: '20' }];
      const asc = op.execute(
        { type: 'sort_numeric', column: 'amount', order: 'asc' },
        ['amount'],
        rows,
      );
      expect(asc.rows.map((r) => r.amount)).toEqual(['9', '20', '100']);

      const desc = op.execute(
        { type: 'sort_numeric', column: 'amount', order: 'desc' },
        ['amount'],
        rows,
      );
      expect(desc.rows.map((r) => r.amount)).toEqual(['100', '20', '9']);
    });

    it('UT-SORT-3: preserves relative order of equal values (stable sort)', () => {
      const rows = [
        { score: '10', seq: 'A' },
        { score: '20', seq: 'B' },
        { score: '10', seq: 'C' },
      ];
      const res = op.execute(
        { type: 'sort_numeric', column: 'score', order: 'asc' },
        ['score', 'seq'],
        rows,
      );
      expect(res.rows.map((r) => r.seq)).toEqual(['A', 'C', 'B']);
    });
  });

  describe('RenameColumnOperation (UT-REN-1..3)', () => {
    const op = new RenameColumnOperation();

    it('UT-REN-1: renames column and updates row keys', () => {
      const rows = [{ old_col: 'val', other: '1' }];
      const res = op.execute(
        { type: 'rename_column', column: 'old_col', newName: 'new_col' },
        ['old_col', 'other'],
        rows,
      );
      expect(res.columns).toEqual(['new_col', 'other']);
      expect(res.rows).toEqual([{ new_col: 'val', other: '1' }]);
    });

    it('UT-REN-2: rejects empty target column name', () => {
      const issue = op.validate(
        { type: 'rename_column', column: 'a', newName: '   ' },
        ['a', 'b'],
      );
      expect(issue?.code).toBe('INVALID_RENAME');
    });

    it('UT-REN-3: rejects duplicate target column name', () => {
      const issue = op.validate(
        { type: 'rename_column', column: 'a', newName: 'b' },
        ['a', 'b'],
      );
      expect(issue?.code).toBe('INVALID_RENAME');
    });
  });

  describe('DeleteColumnOperation (UT-DEL-1..3)', () => {
    const op = new DeleteColumnOperation();

    it('UT-DEL-1: deletes specified column cleanly', () => {
      const rows = [{ a: '1', b: '2' }];
      const res = op.execute(
        { type: 'delete_column', column: 'b' },
        ['a', 'b'],
        rows,
      );
      expect(res.columns).toEqual(['a']);
      expect(res.rows).toEqual([{ a: '1' }]);
    });

    it('UT-DEL-2: prevents deleting the last remaining column', () => {
      const issue = op.validate(
        { type: 'delete_column', column: 'a' },
        ['a'],
      );
      expect(issue?.code).toBe('DELETE_LAST_COLUMN_FORBIDDEN');
    });

    it('UT-DEL-3: detects missing column reference', () => {
      const issue = op.validate(
        { type: 'delete_column', column: 'missing' },
        ['a', 'b'],
      );
      expect(issue?.code).toBe('INVALID_COLUMN_REFERENCE');
    });
  });
});
