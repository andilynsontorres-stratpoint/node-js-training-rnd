# Zod 4 + Express 5 validation patterns

Verified against `zod@4.6.7` and `express@5.3.0` in `task-api/` (M08).

## Strict objects survive composition

`z.strictObject({...})` rejects unknown keys. `.extend()`, `.partial()` and `.pick()` keep the
strict policy in Zod 4, so derive create/update/response contracts from one base object instead of
retyping fields:

```ts
const taskBaseSchema = z.strictObject({ title: z.string().trim().min(1), status: z.enum([...]) });
export const createTaskSchema = taskBaseSchema.extend({ status: taskStatusSchema.default("todo") });
export const updateTaskSchema = taskBaseSchema.partial().refine((v) => Object.keys(v).length > 0, {
  error: "At least one field must be provided",
});
```

Lock this with a test that sends an unknown key; a regression here silently re-opens mass assignment.

## Express 5 makes `req.query` read-only

`req.query` is a getter. Assigning to it throws in strict mode. Parse into a side channel and give
handlers one typed accessor:

```ts
// src/types/express.d.ts
declare global {
  namespace Express {
    interface Request {
      valid: Partial<Record<"body" | "params" | "query", unknown>>;
    }
  }
}
```

`validate({ body, params, query })` parses every provided source, aggregates issues, and assigns
`req.valid`. `validated(req, "body", schema)` returns `z.output<typeof schema>`, so the handler's
input type is tied to the exact schema it names and a schema rename fails `tsc --noEmit`.

## Mapping `ZodError` into a fixed envelope

`z.flattenError` is the shortest path to `{ path, message }[]` for flat schemas:

```ts
const { fieldErrors, formErrors } = z.flattenError(error) as {
  fieldErrors: Record<string, string[] | undefined>;
  formErrors: string[];
};
```

Two gotchas:

- `ZodError` defaults to `ZodError<unknown>`, so `z.flattenError<Record<string, unknown>>(error)`
  does not type-check; narrow the result type instead.
- Form-level issues (strict-object unknown keys, `.refine` failures) lose their path. Map them to
  `(root)`; keep the literal validation message stable because tests and clients assert it.
- Nested arrays/objects are flattened to their top-level key. Fine for flat request bodies; write a
  tree walk over `error.issues` if nested paths matter.

## Keep Prisma alignment compile-time, not prose

`z.infer` is the request type; `Prisma.*UncheckedCreateInput` is the persistence type. A mapper with
`satisfies` plus a key equality assertion catches drift before runtime:

```ts
const data = { ... } satisfies Prisma.TaskUncheckedCreateInput;
type _Keys = Expect<Equal<keyof CreateTaskInput, keyof Pick<Prisma.TaskUncheckedCreateInput, ...>>>;
```

Use `TaskUncheckedCreateInput` when the request carries a scalar foreign key (`userId`); the checked
input expects a relation `connect`.

## Response schemas with dates

`JSON.stringify(Date)` already produces ISO strings. A response schema using `z.date()` validates
and strips fields without changing the wire format; switching to `z.iso.datetime()` would require a
transform and change the handler's return type.

## Nullable fields are a contract decision

`optional()` means "absent", not "clear it". If PATCH must clear a field, accept `null` explicitly
(`z.iso.datetime().nullable().optional()`) and make the service branch on `null` separately from
`undefined`; otherwise a `null` request is a 400 even though the service code looks ready for it.
