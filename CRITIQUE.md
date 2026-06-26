# Codebase Critique: Security & Architecture Review

## 1. Security Issues

### 1.1 No Authentication or Authorization
**Severity: Critical**

The API has no authentication mechanism. Any user can create, read, update, and delete expenses and categories without logging in. In a real expense tracking app, data should be scoped per user.

**Recommendation:** Implement authentication using JWT tokens or Rails' built-in `has_secure_password` with session tokens. Add a `User` model and scope all expenses and categories to the current user.

---

### 1.2 No Rate Limiting
**Severity: High**

The API has no rate limiting, making it vulnerable to abuse — someone could spam thousands of requests to flood the database.

**Recommendation:** Add rate limiting using the `rack-attack` gem.

```ruby
# config/initializers/rack_attack.rb
Rack::Attack.throttle('api/ip', limit: 100, period: 1.minute) do |req|
  req.ip if req.path.start_with?('/api')
end
```

---

### 1.3 CORS Configured Too Broadly
**Severity: Medium**

The CORS configuration allows all origins (`*`), meaning any website can make requests to this API.

**Recommendation:** Restrict CORS to known frontend origins only.

```ruby
config.middleware.insert_before 0, Rack::Cors do
  allow do
    origins 'http://localhost:5173', 'https://your-production-domain.com'
    resource '*', headers: :any, methods: [:get, :post, :put, :delete]
  end
end
```

---

### 1.4 Missing Input Validations
**Status: Addressed across multiple PRs:**
- Future date prevention → `bonus/bonus-001-prevent-future-dates`
- Negative amounts and empty descriptions → `bonus/bonus-002-category-edit-delete`
- Duplicate category names → `feature/feature-001-category-management`

---

## 2. Architecture Issues

### 2.1 Hardcoded Categories on Frontend
**Severity: Medium**

The original frontend used a hardcoded `EXPENSE_CATEGORIES` constant instead of fetching from the API. This means frontend and backend could get out of sync.

**Status: Addressed in `feature/feature-001-category-management`** — categories are now fetched dynamically from the API.

---

### 2.2 Client-Side Pagination Only
**Severity: Low**

The frontend implements client-side pagination (10 items per page). However, the backend still returns all expenses for a given month in a single response. For months with hundreds of expenses, this means unnecessary data transfer and memory usage.

**Recommendation:** Move pagination to the backend using query parameters (`?page=1&per_page=10`) to reduce payload size and improve performance at scale.

---

### 2.3 N+1 Query Risk
**Severity: Low**

The expenses controller uses `includes(:category)` which is good. However if this is ever removed, every expense would trigger a separate SQL query for its category — classic N+1 problem.

**Recommendation:** Add the Bullet gem in development to detect N+1 queries automatically.

---

### 2.4 No Soft Delete on Expenses
**Severity: Low**

Expenses are hard deleted via `expense.destroy`. If a user accidentally deletes an expense, it's gone forever.

**Recommendation:** Implement soft delete on expenses similar to what we did for categories — add a `deleted_at` column and scope queries to only return non-deleted records.

---

### 2.5 Seeds File Uses Wrong Column Name
**Severity: Low**

The original `seeds.rb` used `date:` as the column name which caused an `ActiveModel::UnknownAttributeError` on first run. This suggests the seeds file was not tested against the actual schema before submission.

---

## 3. Code Quality

### 3.1 Inconsistent Error Handling
The frontend sometimes uses `alert()` for errors and sometimes shows inline error messages. A consistent error handling strategy (e.g. toast notifications) would improve UX.

### 3.2 No API Versioning
The API is namespaced under `/api` but has no version (e.g. `/api/v1`). Adding versioning from the start makes it easier to introduce breaking changes later without affecting existing clients.

### 3.3 Missing Database Indexes
The `expenses` table has no index on `date` or `category_id`, which will cause slow queries as data grows.

**Recommendation:**
```ruby
add_index :expenses, :date
add_index :expenses, :category_id
```

### 3.4 Original Tests Had Incorrect Expectations
**Severity: Low**

Two tests in `expenses_spec.rb` expected negative amounts and empty descriptions to succeed (`.to change(Expense, :count).by(1)`). This means the tests were written to match broken behavior rather than expected behavior. Tests should define the correct behavior first.