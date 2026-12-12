# V19.1.0

Root cause of 0 listings: results required `job.roles` to exactly include the chip label (e.g. "Travel Consultant"), which almost never happened for Japan travel jobs in public feeds.

Fix: match by domain + soft travel family keywords; exclude tech domain for travel; lower fit floor for travel; keep official priority links; improve empty-state board links.
