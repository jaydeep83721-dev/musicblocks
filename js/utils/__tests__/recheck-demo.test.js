const { recheckDemoValue } = require("../recheck-demo");

test("recheck demo value stays 12", () => {
    expect(recheckDemoValue()).toBe(12);
});
