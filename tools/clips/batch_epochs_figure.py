"""Thirty-second figure walkthrough: one slow iteration, then a fast pass through all epochs."""


def build(r, Script, centre):
    drive = r["drive"]
    thumb = lambda value: (
        drive["x"] + 9 + (drive["w"] - 18) * value / 100,
        drive["y"] + drive["h"] / 2,
    )
    stage = r["stage"]

    s = Script(start=(stage["w"] * 0.52, stage["h"] * 0.56))
    s.wait(10.2)
    s.move(thumb(4), 0.45).wait(0.1).drag(thumb(88), 0.8)
    s.wait(0.15).move(centre(r["speeds"][2]), 0.35).wait(0.1).click()
    s.wait(17.42).wait(0.11333333333334)
    return s
