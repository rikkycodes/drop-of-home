"""Read only de-identified trial rows and output aggregate numbers."""
import csv, statistics, sys
from collections import defaultdict

rows=defaultdict(list)
seen=set()
with open(sys.argv[1],newline="") as stream:
    for i,row in enumerate(csv.DictReader(stream),2):
        device,task=row["device"],row["task"]
        uid=row["participant"]
        flags=[row[k] for k in ("complete","assisted","misunderstood")]
        if not (uid.isdigit() and len(uid)<=3 and (uid,task) not in seen
                and task in {"request","register","review","repeat"}
                and device in {"phone","laptop"} and row["seconds"].isdigit()
                and set(flags)<={"0","1"}):
            sys.exit(f"Check row {i}")
        seen.add((uid,task))
        rows[task].append((int(row["seconds"]),flags[:2]==["1","0"],int(flags[2])))
if not rows:
    print("No pilot results collected.")
for task,data in sorted(rows.items()):
    done=[s for s,ok,_ in data if ok]
    print(task,len(data),"attempts",f"{len(done)/len(data):.0%} unassisted",
          "median successful seconds",statistics.median(done) if done else "n/a",
          "misunderstandings",sum(x[2] for x in data))
