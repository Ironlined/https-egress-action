# Ironlined HTTPS egress policy check

Validate the JSON file produced by the [policy builder](https://ironlined.dev/https-allowlist.html) or [Terraform module](https://github.com/Ironlined/terraform-aws-https-egress). Runs locally without AWS credentials, outbound requests or third-party packages. The workflow must check out your repository first.

## Check a local policy with Node.js

With the npm package installed, run `ironlined-egress-check policy.json api.example.org`. An offline test needs just a policy file and Node.js. Save this example as `policy.json` in the current directory.

```json
{"workloads":[{"source":"10.0.1.0/24","mode":"observe","hosts":["api.example.org"]}]}
```

Use Node.js 20 or newer. From a checkout of this repository, you can also run the command directly. The CLI needs no added packages. Pass any hostnames that must appear in every workload rule after the relative path.

```sh
node cli.js policy.json api.example.org
```

Exit 0 indicates a valid policy with the required names. Exit 1 indicates invalid input or a missing destination. Exit 2 indicates a missing filename. The CLI never changes your network. To verify traffic, [run the isolated AWS evaluation](https://ironlined.dev/gateway-quickstart.html#launch). AWS charges apply.

## Check a policy on demand

Save this as `.github/workflows/check-egress.yml` on the default branch and put `policy.json` in the repository root. In Actions, select **Check HTTPS egress** and **Run workflow**. The optional `required` input applies to every network.

```yaml
name: Check HTTPS egress
on: workflow_dispatch
permissions:
  contents: read
jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          persist-credentials: false
      - uses: Ironlined/https-egress-action@d230ddebc259c200c4d10b47b666a65e9cc8dd10 # v1.0.0
        with:
          policy: policy.json
          required: |
            api.example.org
```

Run the sample once, then change only the required hostname in the workflow to `missing.example.org`. The second run should fail. Restore the expected host before using a real policy. [Compare AWS domain filtering options](https://ironlined.dev/vpc-domain-filtering.html#choices).

The job checks disjoint RFC 1918 networks, modes, exact lowercase hostnames and required destinations on every rule. Use a regular file within the checkout, without links or duplicate JSON keys. Limits are 64 KiB and 256 workload rules. The managed stack has a separate 4,000 character limit. This check deliberately rejects empty lists and duplicate hostnames. It cannot test DNS, routing, TLS visibility or actual enforcement. [Verify live behavior](https://ironlined.dev/https-egress-troubleshooting.html) in a test subnet before relying on a policy.

Run `node test.js` for fixture tests. For sensitive reports use security@ironlined.dev.
