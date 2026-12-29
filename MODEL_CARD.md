# Model card · Drop of Hope Flagship

All model outputs are educational. No clinical eligibility assessment, real availability, donation advice or guarantee of response is provided.

## Reproduce

The app runs on the files in api/models. To retrain on Linux with Python 3.12 from the repository root, run the commands below. No external dataset download is required. macOS uses the standard XGBoost package and may need Homebrew libomp for native training. The Docker API uses the Linux CPU package, including for Apple Silicon.

```bash
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r ml/requirements.txt
python ml/train.py
```

Training replaces the weights and report in api/models. Rebuild the API to load new weights. Fixed seed 42. No pickled estimators. The response, shortage and expiry boosters use 70 trees, depth 3, learning rate 0.08 and a histogram tree builder. Exact metrics are in api/models/report.json.

## Public historical benchmark

I. Yeh, [Blood Transfusion Service Center](https://doi.org/10.24432/C5GS39), UCI Machine Learning Repository, 2008. CC BY 4.0. Source attribution and changes are in ml/data/README.md. The bundled file contains 748 historical donor records from Hsin-Chu, Taiwan. Target is a donation in March 2007. We removed volume because it is exactly 250 times the donation count. Equal feature tuples stay in the same fold across five stratified group folds. The standardized logistic model fits its scaler within each fold. Reported metrics pool out-of-fold predictions. The prevalence baseline estimates the positive rate inside each training fold. This is neither temporal nor geographic external validation.

Logistic regression has ROC-AUC 0.744 and XGBoost 0.736. At the fixed 0.5 threshold their positive-class F1 values are 0.198 and 0.390. Different metrics favour different models. There is no evidence here of performance on requests in Kolkata. This experiment does not score app accounts.

## Response workflow

Synthetic generator with 4,000 independent personas, four opportunities each, and a held-out final 1,000 personas. The first three quarters train the models. Scores use neighbourhood distance, a smoothed outcome ratio and days since profile edit. The synthetic target is drawn from an assumed relationship. On 4,000 held-out examples XGBoost and logistic both round to 0.739 ROC-AUC. Ranking by negative distance scores 0.662. This is pointwise classification, not a measured improvement in fulfilment or ranking quality on real requests.

App features come from PostGIS distances, profiles and notification history. The ratio is (accepted + 2) / (accepted + expired + 4) for notified requests. Accepted counts include eventual closures. Cancelled requests and requests taken by another donor do not count. An expiry does not establish that a donor saw or declined a message. A quick response before dispatch of a match notice is excluded. A new profile starts at 0.5 and the day counter starts at zero for imported profiles. Profile edits reset that counter. It is an activity proxy and can bias ranking. There is no automatic retraining.

Exact TreeSHAP contributions are computed by XGBoost pred_contribs for each score. Apply the logistic function to baseline plus all three contributions to recover the displayed score. Attributions describe model behaviour, not causal effects. The app sorts visible pending requests for donors, shows up to five ranked matching accounts per pending request to admins and sends all matched accounts notices. Patients receive a count only. No account is excluded by the model.

## Supply planning

48 centre and group series, each with 364 synthetic daily counts including trend and weekly seasonality. Four prior weeks predict the next seven-day total. Training ends at day 279, indexed from zero. Rolling evaluation uses 12 weekly origins per series, with prior observed weeks available and no future target used to fit the model. Ridge MAE is 3.74 units compared with 3.81 for a four-week mean and 4.16 for the last week. The dashboard retains the last 28 generated days as fixed history. Changes to local inventory update shortage scores without changing the underlying forecast.

The shortage label is demand above available units. For expiry it is demand below the expiring count, assuming those units are issued first, all expire at the end of the week and there are no new deliveries. Quantities are sampled using historical values only. The classifiers have monotone constraints on quantity and its deviation from past demand. Increasing stock cannot increase shortage risk at fixed history. Increasing units due cannot decrease expiry risk. Zero due is forced to zero in the app. Expiry is a user-entered what-if, not a batch tracking system.

The 576 holdouts yield 0.920 shortage ROC-AUC and 0.918 expiry ROC-AUC for XGBoost. These are simulated outcomes. Out-of-range stock scenarios can saturate the trees. Individual risk values are not validated probabilities. Test before any operational use with authorised time-stamped data, unseen locations, calibration, equity review, and prospective evaluation.

## Flagship browser export

The public simulator ships compact tree arrays and precomputed demand forecasts. It evaluates splits using float32 inputs and thresholds. For the three reply features it enumerates the eight possible subsets, integrating missing splits with training node cover. The parity suite compares the baseline, all three contributions, probability, shortage and expiry predictions with Python on 21 deterministic cases using absolute tolerance 0.00001. Run `python -m tests.parity` with the demo served on port 17700. The fixture set is a regression check, not proof of equality on every possible input.

For retrieval, api/rag/evaluation.json reports development results. api/rag/unseen.json reports a separate set of 16 paraphrases. Two reference topics were retrieved first but the answers were declined. The citation consistency check only verifies that the selected summary text is reproduced. It cannot establish that a summary is medically accurate.
