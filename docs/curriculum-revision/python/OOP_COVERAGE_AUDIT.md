# Python Fundamentals: Engineering Edition — OOP Coverage Audit

**Scope:** Read-only audit of `content/books/python-fundamentals/` (`book.json` + all 21 chapters, `49` estimated hours) against internship-ready Python OOP expectations.  
**Status:** Audit Only — no curriculum files, schemas, or packages were modified.

---

## 1. Chapter-by-Chapter OOP Coverage Inventory

| # | Chapter ID | Minutes | OOP Coverage |
|---|---|---:|---|
| 1 | `pyf-01-programs-and-interpreter` | 120 | None (interpreter execution model; incidental mention of property). |
| 2 | `pyf-02-values-types-expressions` | 150 | Minimal (`type()`, built-in classes as types). |
| 3 | `pyf-03-names-objects-memory` | 150 | Object identity, mutability, references (conceptual foundation for objects). |
| 4 | `pyf-04-control-flow` | 150 | None (incidental mention of iterator protocol). |
| 5 | `pyf-05-functions-call-stack` | 150 | None (functions & frames). |
| 6 | `pyf-06-sequences` | 150 | Sequence protocol & dunder/property mentions (`__eq__`, `abc` conceptually). |
| 7 | `pyf-07-dicts-and-sets` | 150 | Hashability & `__eq__` contract conceptually. |
| 8 | `pyf-08-scope-closures-first-class` | 165 | First-class callables; brief contrast with `class` state. |
| 9 | `pyf-09-exceptions-context-managers` | 150 | Exception class hierarchy & `with` context-manager usage. |
| 10 | `pyf-10-iterators-generators` | 150 | Iterator protocol (`__iter__`/`__next__`) conceptually. |
| 11 | `pyf-11-classes-instances` | 165 | **Primary OOP Ch. 1:** `class`, `__init__`, `self`, instance vs. class attributes, attribute lookup, bound methods, `@property`, invariants via exceptions. |
| 12 | `pyf-12-inheritance-data-model` | 165 | **Primary OOP Ch. 2:** inheritance, `super()`, MRO, composition (conceptual), duck typing, dunder/special methods (`__repr__`, `__eq__`, etc.), context managers, `@dataclass`. |
| 13–16 | `pyf-13` to `pyf-16` | 510 | Standard-library/data usage (`__init__.py` packages, `pathlib`, JSON/CSV); no new OOP design concepts. |
| 17 | `pyf-17-testing` | 165 | `pytest` testing (incidental class/inheritance mentions). |
| 18 | `pyf-18-debugging-logging` | 135 | Custom exception/logging usage (`super()`, `__init__`). |
| 19 | `pyf-19-command-line-programs` | 120 | None. |
| 20 | `pyf-20-environments-project-layout` | 120 | Project layout (`__init__.py`, incidental `dataclass` mention). |
| 21 | `pyf-21-http-web-apis` | 165 | Uses `dataclass`, `Protocol`, `super()` in API client/response patterns, but does not teach OOP design principles. |

---

## 2. Coverage Assessment by Major OOP Concept

| Concept | Status | Assessment & Evidence |
|---|---|---|
| **Classes, objects, `__init__`, `self`, attributes & methods** | **Strong** | Thoroughly taught in `pyf-11-classes-instances` (165m), including attribute lookup order, bound methods, and class vs. instance state. |
| **Encapsulation** | **Adequate (could be deeper)** | `pyf-11` teaches `@property` and enforcing invariants with exceptions (`Inventory` mastery), plus `_private` naming conventions, but lacks explicit discussion of information hiding vs. public interfaces across collaborating classes. |
| **Abstraction** | **Underdeveloped** | `pyf-12` introduces dunder protocols and duck typing, but formal interface abstraction (`abc.ABC`, `@abstractmethod`, `typing.Protocol`) is not taught as a first-class design tool. |
| **Inheritance** | **Strong** | `pyf-12-inheritance-data-model` covers inheritance, `super()`, and MRO (`MRO explorer` experiment) well. |
| **Polymorphism** | **Adequate (implicit)** | Duck typing and operator overloading (`Vector` in `pyf12-p3`) are covered, but runtime polymorphism across interchangeable strategy/service objects is not practiced. |
| **Composition** | **Underdeveloped** | Mentioned and contrasted conceptually in `pyf-12`, but **no** coding exercise or mastery challenge requires building collaborating objects via composition ("has-a" over "is-a"). |
| **Abstract classes (`ABC`) & `typing.Protocol`** | **Missing / Fragmented** | `abc` and `Protocol` appear as incidental terms in `pyf-06`, `pyf-11`, `pyf-12`, and `pyf-21`, but neither `abc.ABC`/`@abstractmethod` nor `typing.Protocol` is systematically taught or assessed. |
| **SOLID principles** | **Missing** | Zero coverage of Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, or Dependency Inversion in any chapter. |
| **Collaborating-object system modelling** | **Missing** | `pyf-11` (`Stack`, `Inventory`) and `pyf-12` (`Vector`, `Entry` dataclass) all test **single-class** implementations in isolation. |

---

## 3. Specific Gaps (With Evidence)

1. **Single-Class Exercises Only:**
   - `11-pyf-11-classes-instances.json`: Practice 3 builds `Stack`; Mastery builds `Inventory` (one standalone class).
   - `12-pyf-12-inheritance-data-model.json`: Practice 3 builds `Vector` (`__repr__`, `__eq__`, `__add__`); Mastery builds a frozen ordered `@dataclass` `Entry`.
   - **Gap:** Learners never model a multi-object system (e.g., `Order` + `LineItem` + `PaymentProcessor` or `Repository` + `Service`) where objects collaborate via interfaces.
2. **No Formal `ABC` or `typing.Protocol` Instruction:**
   - `pyf-12` teaches duck typing informally, and `pyf-21` references `Protocol`, leaving a gap between "duck typing" and modern typed Python interfaces (`typing.Protocol` / `abc.ABC`) expected in internships.
3. **Composition Is Conceptual, Not Practiced:**
   - `pyf-12` discusses composition vs. inheritance, but neither its Guided Practice nor its Mastery Challenge requires composing objects or refactoring an inheritance hierarchy into composition.
4. **No Practical Design Principles (SOLID):**
   - Internship-ready learners are expected to recognize God classes, tight coupling, and dependency injection basics (especially before Pack 03 FastAPI `Depends()`), which are currently absent.

---

## 4. Recommended Chapter-Level Additions (No New Book Needed)

1. **Enhance `pyf-12-inheritance-data-model` (primary target):**
   - Add a dedicated section/subsection on **`abc.ABC` (`@abstractmethod`) vs. `typing.Protocol`** (structural vs. nominal subtyping).
   - Add a concise, practical **Design Principles (SRP, OCP, DIP)** callout showing why composition + `Protocol` enables swapping dependencies (e.g., in-memory vs. HTTP/file storage) and easy `pytest` mocking.
   - Replace or supplement one single-class exercise with a **collaborating-objects composition exercise**.
2. **Reinforce in `pyf-17-testing` & `pyf-21-http-web-apis`:**
   - In `pyf-17`, add a brief example showing how dependency injection + `Protocol` makes unit testing with fakes/stubs clean.
   - In `pyf-21`, explicitly connect the HTTP client/handler `Protocol` to `pyf-12`.

---

## 5. Proposed Learning Outcomes & Practical Exercises

### Proposed Learning Outcomes (to add to `pyf-12`)
- **Apply** composition to model collaborating domain objects (`has-a`) instead of deep inheritance (`is-a`).
- **Create** explicit interfaces using `abc.ABC` (`@abstractmethod`) and `typing.Protocol` for structural subtyping.
- **Evaluate** class designs using Single Responsibility and Dependency Inversion to keep business logic decoupled from I/O.

### Proposed Practical Exercises
1. **Composition & Collaborating Objects (`pyf-12` Guided Practice):**
   - Model a `NotificationService` composed with a `Channel` `Protocol` (`send(recipient: str, message: str) -> None`), implementing `EmailChannel` and `ConsoleChannel` without inheritance, and verifying polymorphic dispatch.
2. **System Modelling Mastery (`pyf-12` or `pyf-17`):**
   - Refactor a tightly coupled `ReportGenerator` class (which hardcodes file/JSON formatting and storage) into collaborating components using `Protocol` + dependency injection, and test it with an in-memory fake.

---

## 6. Estimated Additional Learning Time

- **+1.5 to 2.5 hours** total (expanding `pyf-12` from `165m` to `~210m–240m`, and `+30m` across `pyf-17`/`pyf-21` reinforcement), bringing the Python Book from `49h` to `~51h`—well within Pack 01's scope without needing a separate OOP Book.

---

## 7. Recommendation

**Yes — the existing Python Book (`content/books/python-fundamentals/`) can and should be strengthened in place without changing its 21-chapter structure or creating a separate OOP Book.**  
Its foundational mechanics (`pyf-11` and `pyf-12`) are already strong; adding `ABC`/`Protocol`, practiced composition with collaborating objects, and pragmatic SOLID/DIP examples directly inside `pyf-12` (with light reinforcement in `pyf-17` and `pyf-21`) will bring it fully up to internship-ready Python OOP standards.
