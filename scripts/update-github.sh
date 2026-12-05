#!/bin/bash
# Refresh the GitHub contribution snapshot used as an offline fallback by the site.
# Usage: ./scripts/update-github.sh   (requires the GitHub CLI, logged in)
set -e
cd "$(dirname "$0")/.."
GH="${GH:-gh}"
"$GH" api graphql -f query='query{user(login:"Manjurul-Islam"){repositories(privacy:PUBLIC){totalCount} contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}}}}' \
  --jq '.data.user | {updated:(now|todate), repos:.repositories.totalCount, total:.contributionsCollection.contributionCalendar.totalContributions,
        days:[.contributionsCollection.contributionCalendar.weeks[].contributionDays[] | {date, count:.contributionCount,
        level:({"NONE":0,"FIRST_QUARTILE":1,"SECOND_QUARTILE":2,"THIRD_QUARTILE":3,"FOURTH_QUARTILE":4}[.contributionLevel])}]}' > assets/github.json
echo "Updated assets/github.json"
