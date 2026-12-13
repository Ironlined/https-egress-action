# Ironlined HTTPS egress policy check

Validate the JSON file produced by the [policy builder](https://ironlined.dev/https-allowlist.html) or [Terraform module](https://github.com/Ironlined/terraform-aws-https-egress). Runs locally without AWS credentials, outbound requests or third-party packages. The workflow must check out your repository first.

```yaml
permissions:
  contents: read
steps:
  - uses: actions/checkout@v4
    with:
      persist-credentials: false
  - uses: Ironlined/https-egress-action@v1.0.0
    with:
      policy: policy.json
      required: |
        api.example.org
```

Sample policy.json

```json
{"workloads":[{"source":"10.20.10.0/24","mode":"observe","hosts":["api.example.org"]}]}
```

The job checks disjoint RFC 1918 networks, modes, exact lowercase hostnames and required destinations on every rule. Use a regular file within the checkout, without links or duplicate JSON keys. Limits are 64 KiB and 256 workload rules. The managed stack has a separate 4,000 character limit. This check deliberately rejects empty lists and duplicate hostnames. It cannot test DNS, routing, TLS visibility or actual enforcement. [Verify live behavior](https://ironlined.dev/https-egress-troubleshooting.html) in a test subnet before relying on a policy.

Run `node test.js` for fixture tests. For sensitive reports use security@ironlined.dev.
