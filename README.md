# Koniverse plugins for Claude Code

A [Claude Code](https://code.claude.com/docs) marketplace with the plugins of the Koni products. Its name is `koniverse`.

| Plugin | What it does |
| --- | --- |
| [`koni-id`](plugins/koni-id) | Helps the team of a Koni product sign its users in through Koni-ID, protect its API with Koni-ID's tokens, and review what it has |

## The `koni-id` plugin

Ask Claude for what you need, such as "add sign in with Koni" or "review our Koni-ID integration before we go live". Claude picks the skill. You can also name it:

| Skill | Use it to |
| --- | --- |
| `/koni-id:sign-in` | Sign users in, keep them signed in, read their profile, sign them out, and connect the users your product already has |
| `/koni-id:protect-api` | Accept only the right Koni-ID tokens in your API, and call another Koni service |
| `/koni-id:review` | Compare an integration with the rules, and get each problem with its file and line |

The skills follow the [integration guide](plugins/koni-id/guide/INTEGRATION.md) of Koni-ID, for products with its SDK, [`@koniverse/koni-id-sdk`](https://www.npmjs.com/package/@koniverse/koni-id-sdk), and without it. When your product has the SDK installed, they read the guide of that version. Otherwise they read the copy in the plugin, whose version is in [SOURCE.md](plugins/koni-id/guide/SOURCE.md).

- **The plugin gives advice, not a guarantee.** Claude can still get an integration wrong. Run `checkTokenStore` and your own tests, and have the code reviewed by a person.
- **Never give Claude your client secret.** The skills do not ask for it. Put it in your server's environment yourself.
- The plugin has only skills and documents: no hooks, no MCP servers and no programs. The first time Claude uses a skill, Claude Code asks you to allow it, because the skill may read the plugin's guide without asking again.

### Install it

You need Claude Code, and no access to anything else: this repository is public.

**For yourself**, in Claude Code:

```text
/plugin marketplace add Koniverse/koni-claude-marketplace
/plugin install koni-id@koniverse
```

**For everyone who works in a product's repository**, commit this in its `.claude/settings.json`:

```json
{
  "extraKnownMarketplaces": {
    "koniverse": {
      "source": {
        "source": "github",
        "repo": "Koniverse/koni-claude-marketplace"
      },
      "autoUpdate": true
    }
  },
  "enabledPlugins": {
    "koni-id@koniverse": true
  }
}
```

Claude Code reads it only after a person has trusted the folder. If the plugin is not there then, they run this in the repository, with Claude Code 2.1.275 or later. It changes no file of the repository:

```sh
claude plugin install koni-id --marketplace Koniverse/koni-claude-marketplace --scope project
```

### Update it

Claude Code does not update the plugins of this marketplace by itself, unless you turn that on: `/plugin`, *Marketplaces*, `koniverse`, *Enable auto-update*, or `"autoUpdate": true` as above. To update by hand, in a terminal:

```sh
claude plugin marketplace update koniverse
claude plugin update koni-id@koniverse
```

Then start a new session, or run `/reload-plugins`.

## For maintainers

Changes reach `main` through a pull request. Everything here is public, the history too: write nothing private.

### Release a new version of `koni-id`

Do this after each new version of the SDK, since its package holds the guide, and after a change of a skill. Users get a change only when the version of the plugin changes.

1. Copy the guide. This needs read access to Koni-ID's repository, for the commit of the SDK's tag:

   ```sh
   scripts/sync-guide.sh
   ```

   Never edit the files in `plugins/koni-id/guide` by hand.
2. Read `git diff plugins/koni-id/guide`. Does a skill name a section that was renamed or moved, or miss a new rule? Mend it. A skill has no rule that the guide does not have.
3. When a skill or a rule changed, measure it. This runs Claude on your own account, up to the limit in `MAX_COST_USD`:

   ```sh
   scripts/eval.sh koni-id
   ```

   The review must find every planted mistake.
4. Raise `version` in `plugins/koni-id/.claude-plugin/plugin.json`: the minor version for a new skill or a change of what the skills do, the patch version for anything else. It is in no other file.
5. Check both files, and open a pull request:

   ```sh
   claude plugin validate --strict .
   claude plugin validate --strict plugins/koni-id
   ```

6. After the merge, on `main`, tag the release: `claude plugin tag plugins/koni-id --push`. The tag is `koni-id--vX.Y.Z`.

### Add another plugin

Put it in `plugins/<name>` and list it in `.claude-plugin/marketplace.json`. Its eval cases go to `evals/<name>`, outside the plugin, so that nobody installs them.

## License

[MIT](LICENSE)
