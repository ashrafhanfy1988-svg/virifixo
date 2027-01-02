import json
import sys
from pathlib import Path

from raiw_source_classify import SourceClassifier

paths=[Path("fixtures/chatgpt-1.png"),Path("fixtures/parrots.png")]
classifier=SourceClassifier()
results=classifier.classify_batch(paths, max_workers=1)
rows=[]
for path,result in zip(paths,results,strict=True):
    row={"fixture":path.name,**result.to_dict()}
    rows.append(row)
    print(json.dumps(row,indent=2))
assert len(rows)==2
for row in rows:
    assert isinstance(row.get("synthetic_detected"),bool), row
    assert row.get("reason") is not None, row
Path("raiw-smoke-results.json").write_text(json.dumps(rows,indent=2)+"\n",encoding="utf-8")
print("RAIW local CPU inference smoke test completed. Results are candidate-only and not VIRIFIXO accuracy claims.")
