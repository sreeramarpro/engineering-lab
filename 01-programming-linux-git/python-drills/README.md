# Module 1.1 — Python Engineering Drills

These exercises focus on Python patterns you will actually use in backend, data engineering, and infrastructure work:
- Streaming files with generators (constant memory)
- Grouping, deduplicating, and aggregating structured records
- Computing latency percentiles accurately
- Recursive normalization of nested JSON payloads
- Retrying flaky operations with backoff logic

## How to Run

From this folder (`01-programming-linux-git/python-drills`):

```powershell
python -m unittest -v test_exercises.py
```

Right now, all tests will fail with `NotImplementedError`. Implement each function in `exercises.py` one by one until every test passes.

When all tests pass, mark milestone `1.1` complete:

```powershell
python ../../progress.py complete 1.1
```
