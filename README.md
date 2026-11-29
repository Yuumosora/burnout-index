https://docs.google.com/forms/d/e/1FAIpQLSc3WV2WPoQZ5_mwd10zEVu5nccv-NWxRS0xcjOhSDuRWuIaSQ/viewform

Student Burnout Index
A live statistics website that analyses a student survey about burnout. Anyone can fill in the survey, and the website updates its statistics automatically as new responses arrive.

How it works
A student submits the Google Form (English, Russian and Kazakh).
The answer appears as a new row in the linked Google Sheet.
The website downloads the sheet as CSV every 15 seconds.
All statistics are recalculated in the browser, and the page redraws.

Submit the survey, wait a few seconds, and the respondent counter and the results change. There is no server and no manual export.

The Burnout Index

Six scale questions (1–5) are summed and converted to a 0–100 index:

index = (sum − 6) / 24 × 100

Level	Index
Low	below 33
Moderate	33–65
High	66 and above
What the website calculates
Respondent counter, mean, median, standard deviation, standard error
95% confidence interval for the mean and a one-sample t-test against 50
Distribution by level and a histogram with a fitted normal curve
Pearson correlation (with Fisher confidence interval) and simple regression for each habit
Multiple regression behind the calculator, with a 95% prediction interval
Welch t-test, F-test for variances and a two-proportion z-test between groups
Chi-square test of independence
