/*
 * Six South 6S Virtual Office.
 * Character sheets and the idle/walk/type/read state model are adapted from
 * Pixel Agents at commit cd0343b4ea7c3acf231db6cd07d43a59e3d69cf3.
 * See PIXEL_AGENTS_NOTICE.txt for MIT and upstream-art attribution.
 */
(function(){
"use strict";

// One office, two floors: the fund (rows 0-35) and South Research (rows 36-55).
const TILE=16,COLS=90,ROWS=56,W=COLS*TILE,H=ROWS*TILE,CORE_ROWS=36;
const SHEETS=[
"iVBORw0KGgoAAAANSUhEUgAAAHAAAABgCAYAAADFNvbQAAAIrElEQVR42u1dy27lRBC1YAYUpJC5aHgkQ3hpeAgBixEZMUiMRmxQ2ERCyiL7WSEB2/mAERIrlrCLBCvYIPgBVvwDW2A138DikjIuq9yurn6V3W6nLZVyY9/jatepLvve1Ek32+22qVau1SCsgUC63do/3NqsMTa1QWT2vxoCIUi/fn3c27f377SBg59ffPLGKJhaBKT6rwR2wYMgoWHQ3n/5lT6Y9Di8X4uAVP+XnkAIEgQFAwX21advtwavaRDRYJ8WAan+iychoYJZA4gkUCIoOTSAqQSk+tcq4bnxMRXMGkDT8ERTEJDqX+senhMfW8EmI3BOvMY9PCc+pYKtgsApSnhuvG8FG5yAZolZCnAQYHhCbQI0/aeW8Nx43/iNAoiZg7UawXMQkOp/TRUkiEA8SAP36MeHrZmvweB9mgRo+b+0BNLHXwgUPCCBYeDo73988+XoKSqVgFT/ayEwpoINHoOP736w/ff377b/HxkGEDY4Bu/hPsekEJDqX7OE58aHVrBRACFgsJ2cnGy3f/7WWvv6YoNjNgJTEyDFv+Y9PAc+pYKNvkmAAP39/YM22AiE17CPBk+TgFT/qSU8N55WMKxWXAUDMyvYIIBPvvjednP/pzZQYA8/+7A1/B2OwXu0CdDwn1rCtfChBJDrb49jBYOkx304AeAYOdfwD7oYvM3xg9Zgu/LE1dZgw/0YRO5LWV8CJGyMf80SnoCPIiC1gg0DiEGyBBC38/PzrSYBYN05B75Y/IVJBKbew3PiaSLYZjD71wgawL17n7MBxMHhIFgCHQlgIwCMOf8ID2PjEoiWYFcJh/d0NsDjfh98d72sfxcB3C0Az+dbwQa+zQDCGzBQHIFQw00C6eyxJQAlgCMBzgnnthEIWBibmEBdBbAFoAv+yD8dP5LIBpBUEBpEX/9SBYqtYKMA2gikA5Nmjw1PCbCRQC/UhnclkBQAm39z/FIAbQmIuDvP3RTNVoFi8aMAUgLohgHkHkDo7PEhkCOBXojk3yeBXASa/s3xhyYATSAI8l//PBqNH/bBMVcFCMWbNbwh9wjWrjzzEvsxgJYpFwF4IzfvIXBul38Yo+k/JIFs/rnx+yYgTSAMMp01P/z8S7/PVQFC8SyBeB+jBvvgmh/b2ZM+x0URgFt3bqt/Ce9LAN67TDxXAXwTgCYQnSXmhgRIFSAUz84ADCA+VR0dHW3Pzs7Yx9iQBHARiLvBF/jEpzaKt1UASoArgVwExuCRWDqDYObgLMJ9rgoQimdnAATv4OCgDeBTu9f6zyaHh4diUw6XAL4E4Nb5GPiGsSChPhUgNoE08K57mDbeOQMaYbOVQJoAIQTY3MRWAC6BQgiMwbueIrXx4gzYbDZNCIGWBPAmgNu6MXhXAFcCSRWgRLx6YypNgN3d3QbMRYCWf6wAUgJJFaBE/Oo6m2MSqGR8FYhUfWC1RekDQ/r7pyiBOfyvRl6Ghv0d2CpAG3RoELUIWIL/nPhkArm+fggW122Fff2aBOT2vwR8bAL0XVW0YwqDZ/b44zGzLS6VgNz+c+NTEmAQQHRAHZt9/ra+xhQCluI/Fz4lAdgBmD2M5uCmJiCX/9z4mARQDWDFz5+ANYCF40fiDDp96c2TU55qXkBu/8UTaJ7A7OuntXgOAub2nxufTCAGyMfQiSYBuf3nxscmwOBziE/wuP+ykEpAbv9LwMcmwKg1HBpmbI6xmcb2TUQsAUvwnxOfkgBsALkg4n6XNiCWgCX5z4GPTQBWHnb0zpt9wNBgn48+MIWA3P6Xgg9JAFafZ3ZkmX35UxGQ239uPLYMSnhZXiYFL0AfOAlW0X8XCNqY28sKYsefev2xeKs8TDIfdU3oRczm/8Kgu9nUJsA+L/+e6qK58FZ9IGc2fZ4GASn+EevrH+VytLU9FG8mQOj1a+Gt+kBbZzInDeP0gRIBNn2gj39O2UTFIS7/3DlMaZ2El8Qp+B4JjxVAC2+Vl8UG0CcBuCRwBdElLzPVSRJe0ib6jN8lT5sTb9XnTRVASR/oE0BbU5QvAV37PHfdXtoIX3naXPjJ9IGhF5CiD+TkYa4EWAt+NfpA9C9JxHCmrQm/Cn1g7QstXB9YCSxcH1gJLFwfWMUthesDK4HVKoHVKoHVKoGVwGqXlcCqsM1MYCoBFBcqcNTyXzJehcAUAqjGLVTgqJUApeOjFboaBNDu4lCBo4b/0vGxCaBGANW4mfo2lzpH03+p+NgEmISAUHmVpv/S8VEKXU0CKn7eBK4BLByvOgDUuIUKHCuBSgRqEcANQhI4avkvHa82A2MJMG+4FAeGfxeErjQqcNTyXzo+JgHUCJA0brh8DWz7+/v9IlLaCbBEvLHuUW9aCaxGAN04PC4KBa0VXGe2hv9S8JgEGgmgSgB3Dlg0CvFgdB1B7QQoBc8RGJsAagTYluQBORRgEGdbckczAUrAA6ZbDyI6AQAvdobZCPD5Np3q3XBBxZB/+hrqvzQ8WaHFlgA9nksAxAcRIM0gSS/oQ6BL8LgEfPD1W/zTlVhsBEr+KT6IAGnpOBNLNYPwGtYg8g3ivdu3RoLHlATSwOMKnD7XL/nnyEvBiwRQRSgSIC0dR/Hmipy+BHLkhQZwSrzv9Uv+Q8mT8I20Fh+uaAknQAJ8s89ckVOLwNQAxuJDZvCc43cu5ogncBHAKZTMFTl9tQ1TBFCDAHP16SWM3/r436/56vkgQgncef2jkcYNsKenp40vgaZELeRBaEq8L4Fzjd9cybnZeetjVmAI4Hdv3218mnq4VcCuPvuaVRzjIxKl30Kg6KbiDQKv33i1kf5Tg88AbDpBqguUCLx24yY7BpCoUZlaKB7PsTa8eYJe20cJa0nzHIBNJ0h1gY4ZPMDRDDRlahwef78s+BGBVNuHs4aua+caQIhQ1EYgxT3+9POt/73rL4xkalIA0BB/kYCrxA9OIIk7OaGlRKCPUJTDxwhMa2d2tWLtPzcnrg7ZtdaSAAAAAElFTkSuQmCC",
"iVBORw0KGgoAAAANSUhEUgAAAHAAAABgCAYAAADFNvbQAAAIN0lEQVR42u1dPY8kRQytn7AR0m7MBqfNSICEACIE0opwCYiJSCFCBJfwCyBDOjISJHI+Ev4DKVx0ITFBs26tR263XR+2e6p7rkYq3cx0v3aN36uu2hu/qTRNUxrtuG0k4egEfv3RM6lNSlud6+1A7/iXRuCcqJc/fDq3f/94Pjd8L5dIKwHe+INAkrzfvvyAJ2rR4BickyHDIwBT/EGgMGoqCJiiCPDGHwSS5NcSoJDgEYA5/iBQmLMqCZgiCPDGVxZG1jnYO4effRHWnYDIERiwCOuNbxbAxYzAiDm4M94kgIsZgRGLsN54iwCyQ5Z2oDCkQwXQEp+OPk/8znizAFYdgOevfnw+NzyZvo4mwBtfWrRY7gC98VYBrIJDolJKc+OvaVJJIK8AXPEvZASaBZD4vTXN/789nRKGCcT3SvdqgwBc8ccIJCfgAXjc399P01+/zG1+/viomVw9ArDEHyNQuPA/3381/ff7dycC4Dm8V+qoVwCW+Lk/3Fvm4N74sDnw6upq+vC9d+b26zefzw1fw7FoArzx+Qi0LsJ6460CWFzgz2+/mO7u7qbb29vp5uZm0eA9OAZkMAV5BXC6Bly7FB/6mItvmYMj8XiuhMf3IheBp79DIME0gVLDBMK50t8wNQIQCDjFp3gtPvSRxXfPwRF4ShJOIfgapxB6TpQA0mNy51ZKIBzHDwTPEQf9ev/tt6oFgAQgnsan1y8JCHERc3A0/kTkE54nX5qCrAJYJRBuc9IIwuM8gXBdJB+OlwiUrkEFRASyGsHQNy6giDm4N94jAJVASgQ+x7mMJh4JxM5qAqAEcBJoH3D0SfE1Ar2LsN54jwBWCYQgmHDa4L2nY0kiEEdPTgBIgDQCsZXiSwJyLsK8i6gF/t033sy20iKwhFdHICavdAvkJNI5sEYA0ij2xkcRORZhnkXUCQ/ihCT//fLVxB/wHhzDO4i0CEQB5PBcQNnkUfVpSUQCrQRExKd3gdZFmHcRxedwSDI86Kh58dPPp/dyeBRAC36RQN5Z2ugxiUArARHx+TwsLYK0RVjtIqpWAEiA9KAjMAq/SmJNk26hVgIi4ksE1i7CahdRNQTyEQgjB0dRDYEWfKpQYso1fgttJaDUSiOH1sRo82/NLbxmCtAWcnQxV5rDAA/nRuHn5POGSpSO8YYEUiwVACeg5pot/aHkeW/hEfjSKjIaH1KbWEp4DQHW5p1Dj44/fGGrdw49On5YtIY/cLThDxz+wHh/IP1GGGs0zukP7BT/sN6I8NJwAwG94+8Bb/ZGrCqDCx3Y3B/YI/6evBG1AtisNLyRgN7xd4EP80ZUdmDTushzx9+bN6JWABdDgDd+b7ynLjTReoyaDmyl4N7x91SZXSuAxQWkDtALsHvwRP6OcxPQO/4e8O4RiAewGpjW5eOF6Xk0gREE9IzfG28VwOoC9GSeOPo8moA9xO+JtwpgVdlML8KHLBu+UQT0jr8bvEUAiQ5ZKVH4nL/WStMNBOwifke8SwCJnlhKmtTJKAJ6x++NtwpgoSCJfa4A/n4UAb3j98ZbBbD6kQAKkJrkzfMQ0Dv+XvBWAawKY0u1/1ic9HgB8TdaWgnYQ/yeeK8AmkvTsbScfy/lIWAv8XvhPQJY1V/mEoid1ApTvf5AvHbJnsbtbVEC2AO+JADEowBWCSz5A6WCX8TWmEPwPOkaudJ4LKcrlcbXmlsuBS/ay7TS8prkW/2BvCBYs6dp1eIlg2oJzz9/rcG0Fe+Nz/FN/jzNWxDlDyTXbyprl+4gWnyprJ3ejkv4nLexBi/Vs3rwbn8eT/65/YFeg6rXYNqKzwnIgg/zBvTyB3KDC6pYaWpVN71ODV4bQefGh9b29/QHvrZ1oVG1/b39gYNAoz8w0tzh9Qe+lgR6/YEStoc/cJhbgryB5/YHDgJHEgaBow0CRxsEDgK7mDQHCQEEegnwWKQ2iH84fDSBHgKaLVIbCODo+CYBRBPQbJGKjn9wfLMAIgkwGTSiBXB0fKsAIglYGTSw8zmLVHT8A+NNAkiRBPBy8B4CODq+VQApmgBa13huARwdbxFAiiRAMmicUwBHx1sEkCIJ4Coq3cPZfwSECODo+FYBpGgCqMcNGq8qxu8JERcZ/+h4iwBCCaArJ6kcHDew0PDe+EfHWwQQSgC3SdFO4ZYy19fXi5/u3yL+nvB0uxy2vU6KuINFEbC4d+PuI/Q6EBgeDw8Pi70TthDA3vFUBF4BRBGw8nDDcb6dGjS4Lt34Ijr+EfAlAlsEUEUA/FtDAO8AdRohju9aEhn/SHjAPW0nYBYA4KMIWP3vOXcbPW38lJSvY0IEcBT8IwGJbPBhEgDiswRgeSCaVrQPoNVz4g5cxLMglpNrO4FSX2JBAJvi6aYhtQKW4mO+6UYeNQJAPManePX7KEoAEkhHVM5jgMGYHU3d/YzH/uyTj0VzaSGBi/ci8ZAHKmbhFlodn5PXKiCOFwngo48SIG0AqREo4SUC6Wsgj3rktARqeGrRisLTfJQ+f018Sp4Xv7oATTy1POf278uNQLobmJVAbwK9eD6Cc/3fIn4OLxLIE58zpUibb/APnfPoaQLI3QJrExiJx88PFq8e8TW8SABPfC0B1JxI1cufc3tYibwWAeQIuER8KAHUHqw1yd8XFV/bxYw+5y7XVjw83wMeceEEtFrMouIzhy62Uzw0lhLXlAvvjR+FDyWg8LMhqq04Ir6SgEUimO3NhffGj8IvEpgzd+b2kdcsZjW+wNIiSvkVi+wtSEsEWQgkTmAr3hs/Ci8mMPc7KFICLcZMjcBSH4ZDd5hbLqr9DxcCtoNy5xOOAAAAAElFTkSuQmCC",
"iVBORw0KGgoAAAANSUhEUgAAAHAAAABgCAYAAADFNvbQAAAI/klEQVR42u1dzW4cRRAeCQyWAigmxD+bxDh2kI2IImMBEiBLcIwUZIQEkjnAAfEAROEIEhLikrfgBhdexa8QcQGJEweuw9bYtaqpreru6eqZ2d7tkSqZnZmvq7u+6u1xUp+7quu6KpavlSAsA4H02N7crDWr2JGsEyP7XxoCabD2d3fro3sH9VtHhzPjgUxFgNV/IfAqeBAkCBwYfIYA4mcMKBgGMRUBVv+FwAQEjolfeQJp8N64u9cYBhA/00DibEpFgNV/IZAESyOA3uMBtBJg9U/NsgZb1/AxXsJaAaRBlq71RYDVv0RezEvY2PiYBJgLIAfdmuzMrC8CrP75t0Bua7glAVoBhL+//vikZVIwUxNg9b8MBMbivQGUgonPpiIghX/rGjwmfqEJHBJvXYPHxMcmQCsDHp4cNoECcsEwcPQzPCP9GGAhIJX/FGvwmPiYBGgtoge7d+rvPz2tL++0AwgH3INntH9JiSXA6j/lS9jY+K4JMBdACBgcZ2dn9S9fPWoMzuGAexqB1gSw+O9zDR4SH5MAcz+HQIDOP7zfBBs7AedwjQYvJQFW/8uyhsckQCuAX2y8Uv/15FYTKLCfP/ugMfwM9+CZ1ARY/S8zgT5808A0KE3wfruzXf/3w14TqCdbN1oG1+AePAPPAgY7MA1u9d3NjWACrp6d4a3+MQiWNTgVHp+V8GCpXwLnAvh0snkZxMeX52BwDtfgXCPQQoDVP+mHeQ024JvnEA/LBl7DJQTuETKTJEBwAHF9w3VMIzCGADjn7ccSaH0JGxEflQBzAYTguAiEDMBO0MDh14+PQNoGHQBtQyMQ+iYlECcxdg22ruGUCG0GpX4JnAugRiBcw7WMd4DOHhceCcCOSAMAc+GlBCIz2fQSZsF38U8x3L8vAbj/uQD6CDi+/nIlEYizJ4RAaQbCAW378FICYfBSrMFW/Pub95wm4ZG8LniRwP3XtquNm0f1O6df1gdvflI//PzH5m8wuAb39q6tSwTOZk8IAXwG4QFtU/+0D+gf+ugiMHYNToWHID/78++aH3BNI9CCb/44Pz+fGQYQAgf26nPr9fR6fXFxgeezZymB01nVGE8AToCEp9fAB/gCn3CObbjwIQS6XsKsL1EUD0GGg86aX3//Y3bN578rXiUQgg7nGND63386EYiBDyGAEwi+MGEA40sAug7HvIRZX6IoHgmQDrjHlw8r3jsD8BonL2QGwnkIAbxd6i/kG4CuwyqB0z5oa6j1JQrP4TqdQTBzcBbhNU6eFe+dATy4PgJ5AoQQ4PIR8g1ASeQJxNdw6SWMvkTxNZgnoJYAeO5bwySMBd/8MQ1QyzDw/Do3jUCaAJwACe/zo/VH+jkQnoNg0wSCz2BwLr2E0ZcoXwJKL1GcAJeFENgFn6S07eottDE4cOA4UP45dWm86xskZAbnjF+K4lY6KD5j6Zo6nYVV1zVYam+R8KU8vegDiy2UPrBLdXAf+sAY/7njk+sDaTWwVKvRVwCs/nPHx8Sv9R+KWDjKi0mx1JsW1KQegNV/7vjY+JUAZo4XdQW0QhgboBXCWml47ACs/nPHJyeQVgHzBmin+gqA1X/u+C7xUxvQOkCv9TkAi//c8V3i5+0AgmkjQwbA6j93vC9+3gZcjQ4xAKv/3PG++LUKS2kdvsv6GIDVf+742Ph17oCrNHyIAFj9547n8Wu9xoY2oJWGxw7A6j93vCV+cyUFvgZc+kBLAKz+c8fHxq8EMHO8WFr+7v3DpngHQXAO10L0gZYBWP3njseiKhfeSSBUXUEV1rPHl5VZ1OAa3AvRB8YOwOp/FfFiZbKrAa2wFfWBIR1w6QNj/a8qvgRwWQjEwlhfA1jYmnoAof5dpelD4LXxj9X/Vmk3lqbDw/XTt2dgOOfaAUmdFBoATR/Ykp4x/4B3VUZTvNT/ULw2frimjT8Ub/Uv4UV5mUSAT+BJ9YGuDmj6QK5NkBLAVRpP8VoChZTWa+NHAjUCQvBW/xK+1cDplT5Pa8Al8KT6QFcHXPpAbN+FP3WUxlvxseMPxVv9S3ivPpBrA9bWX6i0GRCaQVoGQ9tc2xCiD0yFt4w/FG/1z/FJ9IGaPG0ofSC/hqoowVrPd8VPk3Dh8En0ga4EGEofuNKFvVZ9oCsBhtIHFgIN+kBXAgypD1xZAq36QI4dUx9YxC0JtA1D6wMLgcUKgcUKgcUKgYXA0USaxYwELopIs6h0jQSOKdIsKt2ITbCKSDJvlW6yDrg0bojtUyS6qvhkBGgaN2kHkq4ixxj/ueGTE5iCALoPXleJldV/7vjQBKhSEiDt/2PRyFkSIHd8aAJUKQmgCptYvNV/zviYBKhSE0B1EFC8BL+un+4+QjvnkliNlUBj47smQNUXAYjHajW+hYy2/1Fq/7nikxEYSoCmcaN43PvAtYVc6gTIHe9LgGQE0IPi6e4ncOzs7LT2IErpfxHxbNeWmUlbqMckQFIC6L8mcDxuKQP1MVp5eir/i47HJOD/GRCTAL0QQGv9+VcA34OoD/+LjtcIjEmAXgg4P6yqn/ZfqnC/IMAgLnADKZP/HPD4C84tCQB4tQPYiRgCgMCpNVIyMDhHSZlW2JTSfw54ssFHVAIg3ksAbgbFdQ3aAK6wIoHf3LhecRJd/qm2oksCpMZ3Gb/LP91aADfy0AikeJ4AFC8S8O3Bmkgg18c5CKw5gSiv9hEI+I/eO6ljAzgrFk6Mh3GEjN/nXyLPglcJQDUtNoAEUH2ci0Au2AwlEMnD7d5iAtgn3jf+EP+cPAte3UUSDOXQlMDAr9CaCzZTEWgNYCy+ywwesv8igXObORICQ74CcfrTnSu74mMD2Bd+Ufuv/q4XKnMOGQAXpaC4UpOWcYFK3wFcVnyrgRdvP6iuPXjUCj4l4Hjr9er22vOdCHSRJxF4fHdL9Y8ai8lkou9AtmL4OQJQDuZqIEQi1pVAaeYyvChTo3j6UoDaxGXHtxrgWj7cti20A1zXp+kCXQQKuNqlE+R4EoCZLTN+jkBNTOnrgKTp03SBksYvRNAZ8g2gBWBZ8WIAtRnj6oB0aLpA3xrq6oM2g4s2oliW9j8kRDdt5u6b4wAAAABJRU5ErkJggg==",
"iVBORw0KGgoAAAANSUhEUgAAAHAAAABgCAYAAADFNvbQAAAH20lEQVR42u1dv6skRRDev0J4uWBi4sEpiqCYmDx4cJEvMzAwNxKMxFDFv0HBAzk4QbnsYSwYyQPBQDyMDuT54x8Yt8atpbamqn9V9cz0bA/UvdnZ+aZ6vq96une36no3DMOuW7vWSdiCgHT79uuvBs12bHNrxML+NyMgJevXn34c/n762zD889fROJFeAlj9dwEP5AFJQBwYvAYC8TUSCoYkeglg9d8FdBBwSfzZC0jJe/bL7WhIIL6mRGJv8hLA6r8LSMjSBKDvcQKtAlj9e43BS+HdBKQkS8dqCWD17zUJWxpfEgATAjnohyffHa2WAFb/rY/hlgA4IRD+PvngwYlJZHoLYPW/BQFL8VECJTLxXC8BPPxbx+Al8asWcE68dQxeEl8aACcR8Ok7b4xEgbhgSBx9DedIHwMsAnj59xiDl8SXBMDJIPrWK/eG/3kZJgTiscM54jcppQJY/XtOwpbG5wbAhEAgDLarq6thePjRaOP+foP3NAGtAWDxX3MMnhNfEgCTzyFA0KP33x5+/+y9YyNgH45R8jwFsPrfyhheEgAnBF5eXg53d3cjUWCfPHhtNHwN78E53gJY/W9ZwBj+SCCSd3t7O9zc3IgG71ESvQTw8G8dg73weK6EB/OeBIoEhkwj0CqA1b/XGGzAH0XCIQRf4xBCz/EKAFUAThyOb3Qc8xSAX5/jUp4AHpMwj0ncUcgDnh7zDoAJgSgEFRH28X2IAC4gF08KAHoMReAC4iMM9rl/xGgB5DEGL40vCQBVQKnn4FjGG0B7jxYAVAAUQboBHCu1nhsS0DoJs+BpIMfwFMPxsQDg+AmBcELIpAiivScUACgA9mIpgmP+tUeQ5xhswb/63PNB88ZPCHz9pavh5+8/Hz58d6/6Fx8P8Br24Rjsa48AjLIUAUKPQOof9qENKf49J2EWPJD89I9nA9/gWKqAOXiVQCAObPj3z+H6+nq00DN836tG4wGQKgB9CqA/8I3XyBGwZBJmnUQhHkiGjfaaL795fDwW85+Lj/YAIJJPXlIEROJTBaAC4uMYfOc8AUonYR6TKMSjANIG78X85+JFAnmk8slLag+E/VQBeBuob96eFAFzJmEekyicC9AeBD0HexEew7HfCz/+g+SD8Uik73GTBOSE89cSPuSD9xzNv2US5jGJwv3YGCZhLHiRQCQ+RGxIQBoAKQLE/GjtiU2CciZh1kkUFSBkKQLm4N1rG6RHbuwR7OFf+kgjBVCMwNbw20huJRvvsfu/SWO4FICA5dez4K3+1bTCbr0+sNta6gNzsoNrPAJL/LeOd68PpNnAUq5GLQKs/lvHl/B38oMiJo7yZFJM9aYJNd43YPXfOr6Uv05g4/hJZjBNJAXDC9AMYS01vPQGrP5bx7sLSLOA+QVoo2oRYPXfOj6HP/UCWgPosZo3YPHfOj6Hv2gDEEwvMicBVv+t42P8RS8QuugcN2D13zo+xt9JYinNww9ZjRuw+m8dX8pfdgNCqeFzEGD13zqe83cyjU29gJYaXnoDVv+t4y38TX7Rjl0gVB9oIcDqv3V8KX+dwMbxYlLT/RdfGH8BRhDsw7GU1HDLDVj9nyNeTC3XMpNT6wNLb8Dq/xzxruVdlhtYS2Z1a/hO4BYFDJWHzXEDVv/nhJ+kdsdS06XMZK/6QHp9LbU9lJoeqmtIwWv3z+srLHir/2BqPWY2Sz0pVFvgUR/I8yG1nqvNYunNhXp+bBofepKEBEjFW/1HP0aklobVqA9MKVGLfYyx4EvvPwdPz/fAb6Y+sAZeun9Itl0T3q0+UGvAXPWB9Bji0bBKam+7FDyez69zyPJeFd6tPlALgDnqA3tir0N9oBYAc9QHnr2A1vpAqZ5vzvrALqCxPjAUAHPUB/bilsbrA7uA3bqA3bqA3bqAXcDFijS7GQVcS5Fmr9I1CrhkkWav0i1YBKsXSbZdpevWgFCNG2JrFomeK95NAK3GTVqBJLfIscR/a/gSAUcRawpA18HLLbGy+m8dnxoAO08BpPV/LDVylgBoHZ8aADtPAWiFTSne6r9lfEkA7LwFoHUQ8BMS/G/rdPUR2rhQidVSAbQ0PjcAdrUEQDz+NsiXkNHWP/L23yo+RcCdpwBajRvFh1YvqRUAreNjAeAmAN0onq8/dHFxMS5kIaUWWv2vEc+Wy6HL65x8JVYaAK4C0G8TOB7XJMIstxDe6n/teAwC/mNASQBUEYBmk/FHAF9DqIb/teM1AUsCoIoA9BqQVg8YxKXklnr4Xzse/4NzSwAAvpoAkEaPdRFSXULtAFg7nizwURQAiM8SgFf31BSQ4nll71L40gDm5XR0IY8QXgsAis8SAPZTFjKm5yNeI1HCv/nyvaGUQFqz6IVHkzLEc/1L4lnwwfoESQBeI6EJyDOyUwXk4pUQWBMfu/8U/1w8C15dhpQ2ViuQjAlIM7S9BLQSWIrP6cFztl8UUKqUzXkEYgPwhkvxJQTWwkOF1WFoWFX71UcoL1XOEYBWKWGpGa9Myr2B0gDA8jYvfK6A3v6TCMTK1lBtX6qAIfFy/adG8Dnh1THQ0gCLgFrj6WehlFkgFqduHa8uQwqGj8CUBmh1fbE6w9AkCkuL6fGUScCBgNH2+N2W8cFlSKVvBrQG5BRmxgQMtSH1cxwnYKv4iQCh4k7pvdhXSVJdYMh/ToFpL/LsxS3N239+7VbDOZpVPgAAAABJRU5ErkJggg==",
"iVBORw0KGgoAAAANSUhEUgAAAHAAAABgCAYAAADFNvbQAAAKCUlEQVR42u1dPY8cRRAdga3jw2f7/IXvzAE2Fk4QlpBONhIgZCCwsLBIsJwQAwGxQwISfgHEkJEgkZ+I+AcOSIHIif8AwXA1bI1raqo/X+3uzXlaat3u7Lyu7nrV073reu5mY2Oj4Xr9wqnm1htn6W/76fULDdXF9ZY+48r3t20LVWl7HfaPQu0dJ2r71ceXyGHtvb2dwd+9ndMNVelEhACJq7E/ExghkJyWSyAaALX2ZwIPCORZwzNHOoxfU/3w6vn+2uJemAA5a2vszwQeEEjO4MecnDlWpc/5nndfOwsTwNha+zOBTx6h/axhB5LDdZXO5HUNIYBnYq19vRGq2QStG+/xCDUfebkEIgRobC2ByCboMOCRAMh2oJ5NHgSU4C37MQfmboIOKz43AFZGoIWPDTiXQHQTtG48GgAjQM7sEZ2BCHjvyhnIPg0A3QStG48GQCOdJx3GN8vXujGUAI0ttS8iGNoErROPBkDDTmKn8N9HP3/XVf1aV4QAjrpa+4sIhjZB68ajAdDc3Hkydf/4/pveOew0XemeW5e2XQigxwBiv8SBkTV0EvgogRwF7MCmabrKTpPv2YG8+CIEML7W/tNEYAg/+B5y+/2bnaP+/2ToQL5G98jvLQgBupbatxxQugk6bHiYQHIYlbt377btn791tXt9UOgz6UCUAAtfYp+aRNZgdA33wKMBYDrx7x8ftP/+/kNPAL2mazHnewRAqX2OYGQNXjceDYBGljt37rSPHz/uHEV1/9svu8rv6TO6h+/vf48TJUVAEyk19j3W4HXi0QAYOe/hw4ft/v6+Wekz6URNYCkBFnml9tFNkDee77XwVC08EgCmA2M1RGANASECS+yjmyAvvCSJlxB+z0uIvMcrAIIzQDuO1zdex2IE5hKgH72yfY0LzUB0E+SFl2NI4elerwAYOZCJkCTSa/6cIkATqMmzAkBes0ikNqltHqS2zxgdQOgmyAsvSnQG8U1eARAk0Jo5vJbpTYycPaEAkATIjmgSea0MzVxNILoJ8sLLQE7hGacJXLQdDQC2PyKQHUg3xOog1ASBPHtiAcAEyFlsrYWxqgMI3QR549+5cDVal4Xvy4unT7SxahEoZ08OAbGvE6X20U2QN56c/Nc/j1pd6FougTX4rjx38Uqz8fJb7akPvm63bj8YVLpGmGePHxsReOvG230lfKxevvh68Hvgou2gfcJTH3NmYO4mDN1EaTw5mYqcNT/98mt/LWW/Ft+VY2deGRBIr+m+vb299v79+4NFOEZgjICD2iRKZ4tsdrutA4zEUx8tAms3YegmSuOZAKvQZyn7tfiuPPN898Wwc97Ozk7nwBc2T/c7q93d3aaEQJ51IQKssrAxsE19YUIXfUwSmLsJ89pE8V5AziCaOTyL+BrdIzcxXvjgDIhOFYNAHQAxAjJL9AmgCeC1Uq+9Yh0N4umzFD4UAOyL1Bom9w2eeHMGbG1tNTUEqgAIEpBTFn0IPgF0Sa3hKQJTa3DIviQgVnMILMJ7JJdKAmUAbG5uNlRTj2AosVVtwlIBlENgDB/aROXiUfsj/ORTy9UmTD9BUmt4ag3WT4DQJioXj9of4eWvATo/ka5xhrAlavHWCdbaR/CofQ88FMAyuVQkjo6SSjmdrUTnV0IAar8Wj47fC1/rv6wOcE7iMhyYg0ftx/Do+FeBj/lvkB0s/xlfpcAPXotMYhcCUPsIHh2/Bx7xX9fAQurVZ/6GMoNlQwTWOr9aAlD7CB4dvwce8V+fGGRlReV0AnUgP+8R+wgeHb8HHvFftAMFTlwKAaj9HDw6/mXic8ZuEpjTCS8HWnjUfgkeHf8y8CX+yyLQakgtqkslALUfw6PjXwU+i0Ar+zfWCW6AJWYoAaj9Wjw6fi98rf9GBFqGQ40JEtwIQO1PDY8GwCg9vaRqiRnqANR+DV5nR68BDwVATyAli5YaXmQVuwQAan/q+Fr/yV8CioCE8RoAah/Bo+Nft//0j6nZxo0foyECUPu1eHT8Xvha/w06QOkCsYbos5g8DCUAtV+DR8fvia/xn6kP2HvzWpf9JCtdy9H2IQSg9mvw6Pg98TX+M3MrQ5nJMXmYTCyKDSBHH1hrvwaPjn/deDd1EUoAar8Wj45/3Xg3AqeKP5IExuRhqyAAtV+CR8e/bvxAnEJrVSo13ZKGeekDZfuh1PaQsqkWj44/F4/aD45fp6eHZpKlLbCcV6sP1NqE0MwNbYRq8ej4c/Go/eD4LZFjqTTMSx+YI1FL7YA5vT4ntV6PP5Vab42/BI/at/BWdnC2Pq/U+d76wBBep8bTe6q5DuT7dRuW/Rw8aj+GHzRQqg/UhbR/q9QHWvjui3HA9kEbTcqBdE8IT/fq8ZfgUfsWftBAqT7QEJasVB/oqbGYrLRAEliqD9TFCoBl6gNnAltTYJGtD9TFCoBl6gNnAg0CS/SBOY/AZeoDZwJbf41eiT5wJuCQEDjXmcC5zgTOBM71aSbQUplS0i4n7rLKlI+Qmc//cyYQJUCKFEOHg9Bfzu2g+zwDYOp4FwIRAqRIUWcZa7Wp/F/XPQNg6viaAHAjgLHcSZ0KrgUcGo/anzq+NgA8CQie/yNT5UJ41P7U8bUB4EZA7BAMjQ1EsJv9KeJrA2ApBKRUNSk8an/q+JIAWAoBM351AezagdzjY2YC/fCuBOjjYyh5if67/tDxMd4BMHU8TCBCgDguu/3o6rlWHicjj45hgYb+IusRAFPH1wSAGwGMJ6EiL7Iy3VCef8AKG88AmDq+NgBcCSDBodz2yo7zkTLb29vdSSj8fz97B8Bhw6tTW+TxOi4B4ErAzd0zfScocvTJW1QotYKzp70DYCp4DgKPAHAjIKRV0O3IcwTdA2Ai+BCBNQEw+jFVn+QVIkA/QkLZ2pRWTxjGWWcvedifGp7/g3MkAAjvRoAl92JdREjX4BkAU8OLAz6qAoDxRQRYh08ti0CJD2kCV42vDWB5apmYeaNjBDQ+FAASX0QAvbYOgAwpnCQ+pA+38F98NsSXOFCeaeiF5xo6ALPEvkUegg8eZEzbV4sA6wBIi0AtiMwlUJNX48Bl4lPjz7GvyUPwowak47mzIYFhikApuPQiEHVgLb5kBq+y/yaBltK15BHIHeAB1+JrHLgsvFhKDlX/g49QLVPOJeD+taa5d+PVkcaNbv/k5Inm862TVQ4oCQDaamthaOwE0hJ8DoHLtG+e3JLTwOL7R9YuTusE6fXx81eaXHzIfm4EhzSKRxE/aODcpctBMFWtWoqdYaQJTAkzuYT6QBI1KVOL4ek9y9v4CUDvqZ2jhtcN9No+SVhH2sKJqQ6EdIIpYabWA+oBWDI1jU8oqI4kfkSg1PbxrFn8TXagVCgaIlDinj35Umf/1LmLI5la7HsU16OOHzQQE3daQssYgTlCUQtfcwDlnFo/18nW/wBCeyAreUjogQAAAABJRU5ErkJggg==",
"iVBORw0KGgoAAAANSUhEUgAAAHAAAABgCAYAAADFNvbQAAAIaElEQVR42u1dv4skVRDuP0DWYEHdQFg4kUUMVgUXo3OFRcFgMTnYRJMLDcRYzBQThdvATAQRwQNRPCMz4SITwcDYQwwETS4wEp5TffMNNTXvd1VP75t7DcX19PT3vtf11ev3brtqenDODd3ate6E1gX0bXt7e85nvnOn6MA2+XdKQDjq8PBwzU5PT0eLObJWAC1/F5A5Dw7b3993x8fHo52cnLijo6PR8H1IDE0A1PJ3AZkD4TRyoE8AciZMCqENgFr+LuDSeeSgXAF8ImgCQMPfBWSjB06Tt8IpBbDgt5qD58CbCUiO487dpgBafqtF2Nz46gCSAkCEbQmg5beag+fEqwJACsBF2IYAWn6rRdjc+KoAoA90En3BG//vt7sO3/k6AJG0Aljxa+fgOfGqAICTcBDOg6Fz/F6M0YbPGgG0/FZz8Nz46gDgRPdu3xqdRosjMjiRf6ZzgLEQQMtvNQfPjVetwgF4580b7sHK1m04EMfoHD6ZWglQy281B8+Nt1iFD2dnZ6PDaDs/P3fu3/ujjfuLjb6jc0Krp1oBLPi1i7C58dpV+GojB//y2YfO/fPnSgDap2NLgYJbrQAafqs5eC681Sp83G4OT7t7N98YHUX24633R8Nn+o7OsRRAy2+1CJsbXx0Al5eXo8F537964j6//pzX6Ds4EThuuQLEsKX8FoswSzzO9eHJrBeBq7+pcQfGDA6Uf5MrFSCGL+G3WgRp8VwkTCH4jCmEnxNaBJYGQFAA6biL189WDdK+lQAw2b7EhQLAcg62wK8JucTzY6FFWG0ArDnw7lefOAjBRaR9OJgiQAooxfMFAD/mE5HaxC2M9iU/MNRHzm85B8+NrwoA7sDvPnrbhUYSHaNzfKOPj55QAECA2ChG+yF+wlMfQwJqF2EaPA/kFN4XeMCnAmADLx1IJ8TM90yKj55YAEBA3yjmozlmEme1CLPCv/TYU1GTeBk8ufjgA8VHH9l3Lzx7zT35+BPumWuHjj7TPh2j/dBDRYyeHAHIQg8zOT/tUx9S/NaLMA1+dPIffzm50TEugBU+6EByHJm7/7e7uLh4YIFREwuAXAHWbqNLPuJGGyUC1izCahdREk9Opo2Pmi9uf7s6luIvxSdHADkydduLBUCuAN7FzII75w6gXYRpFlESDwF82ziCEvyl+CEViXxxkZOjIQMgVwDfYibUnxCmdhGmWURJPB9BNHIwinAsxV+KH1KRWJpkIx2eK0CqvZw7QO0iTLOIkpaaw1L8pfjkCKhxOA+AEgFyRmTpHFx6B6hdRHEBYmaNnyRXUTpcExDqACqcw+UcXBqA28bvZLKrNoBawvcSrV4f2K3XBzacGn+l/AciPAGWGcLbqg+s5W8dr/Iff7CIHAw8upfJpqnU8JoL0PK3jlf5jz/W5zkYHMyTTa0vQMvfOl4dALKgItUAcjQsHaDlbx2vCoBUAxi6aCCU1zjVBeTwt47X+C+rAX6OjIJtXECKv3W8xn9ZDfCs4SkE0PK3jtf4L9mA/H4KAbT8reOr/cdTuEMN8EILnkXsy20svQAtf+t4dQD48vLRQMjQCUsHaPlbx1cHAE/VJpDsjOxYaHLVXICWv3W8xn8bxfXoCDd+jBMvTB0AWv7W8Rb+Cy5mfLb8U8+wJDdxgJa/dbyV/9CoixmRLxqZygFa/tbx5f7z5VaGMpN9OZHaC9Dyt46Xqf0p/9E5awGgzUz2pZenLoCIgblqmdWt4Tdy87sDGxMwNzV9qgLNKfgfJnwwszmUmu5L0LWqD+Tth1LbQ5nRwNM5Pu4cfOj6YaiuKsVr+WN4b2azbyTF8hMt6gNlPmdo5MbS2gnvEzAHn7p+CBjL74zhtfwhfFFqeazA06I+MKdE7aqn1k/Nn0wKS6Wm+7KqausDU/WJNantlnhtan5NeV0pfmfqA1kED6iK8lhObUUQT21r8Fp+Hz6rPvDnO1+7Hz5+b2v1gcRFnCX1gT0zu/H6wC7gDtQHdgF3oD6wC9h4fWAXsFsXsFsXsFsXsAu4lSLNLoKBgFoBNDVu1vwt4k0F1AiQqnGTP60/RQC0ji+u0rUSgP7lOf6hC5A1bpYB0Dq+qkrXSgCOzbkA1LhZ8beOrw0AMwHkz+enLgCdsOZvFV8bAMNcAqAT1vyt40sDYLAUAN+FLsBX42YdAK3jSwNgmEIA/roYfgG+GjdL/tbxNQEwbEsAFGnQL7BzrCV/6/iaABgsBOA1bvICgCPDg136+fzF5405WBsAreNrAsBEAF5lygmAxfuA8PKKEF7L3ypeEwCmAvjq2jiWtoODg7ETeIuJJf9VxPO3rojX6wwWdzAzAeQ9WpLinUT4BV2fgNoAaAWPIJAC1gSAiQDyb3f8P5v0yhjehnyHkFUAtIQPCVgTACYC8Hf5caPzKK2eMMCR8ZpCC/4W8fiBc00AEN5EAFmsiRx/XhQSevGjJX8reBKcveCjKgCAjxZZSAHIbrz2ShCHsl8yH77kORfHp0qbt4Uvya6L8fMXedQEAMcXCUj7P335aVREXmGzVpZV4MSXX3zeTeHAWjysJEE5xC/F0+Kjybk+Ab754N0sASlS+LI3V0ApXo0Dp8TnJCin+EvES+GjqfHoLI+ClHhcQGRoWwqodWAtvmQEb7P/ydT4mnkEHcA9uxZv6UAtnopzlnal+h9Njc/5cYJUlRJKzUpKw3wXUBsAvLxNi68R0JLfW6Ebcn5NbV+oTrAG6+PPjeCHCe8dfbTS1HRAI2Co86v/zP7+a1YfgEeN4q7iveLBcNsYBVgAYblv4cL5b51fL3rxE2FWb++iUmtFneCyZHln8RvOo/8mkHi+nwEhx5a8Rq3k/JwC05oyNThgV/FFxZTa16j1gs5e3NJN2P9troX4uZQZ9gAAAABJRU5ErkJggg=="
];

const TEAM=[
 {role:"ANALYST_GLOBAL",roleLabel:"Analyst, North Book",job:"Analyst",name:"Sloane",sheet:5,look:["light","blond","4A9FE3","","2B3440"],home:"north_analyst",book:"North"},
 {role:"ANALYST_INDO",roleLabel:"Analyst, South Book",job:"Analyst",name:"Dani",sheet:1,look:["tan","black","D89A2B","",""],home:"south_analyst",book:"South"},
 {role:"MACRO_FX",roleLabel:"Macro, currencies",job:"Currencies",name:"Ferrand",sheet:2,look:["warm","dark","3C9C93","E9ECEA","39424D"],home:"macro_fx",book:"Cross-book"},
 {role:"MACRO_GLOBAL",roleLabel:"Macro, world markets",job:"World markets",name:"Severin",sheet:3,look:["fair","grey","3C9C93","","46525C"],home:"macro_global",book:"Cross-book"},
 {role:"BEAR",roleLabel:"The Bear: attacks every case",name:"Drew",sheet:4,look:["fair","dark","B8437D","","2B2430"],home:"bear",book:"Independent"},
 {role:"JUDGE",roleLabel:"The Judge: approves or rejects",name:"Aldrich",sheet:3,look:["light","white","5B2A48","","2B2430"],home:"judge",book:"Independent"},
 {role:"RISK_OFFICER",roleLabel:"Risk officer: can stop any order",name:"Voss",sheet:2,look:["deep","black","B8437D","E8E2E6","2B2430"],home:"risk",book:"Independent"},
 {role:"PM_GLOBAL",roleLabel:"Portfolio manager, North Book",job:"Portfolio manager",name:"Harrison",sheet:4,look:["light","auburn","3B82C4","","2A3340"],home:"north_pm",book:"North"},
 {role:"PM_INDO",roleLabel:"Portfolio manager, South Book",job:"Portfolio manager",name:"Gunawan",sheet:2,look:["tan","black","C98A20","E9E4D8","3A3F4A"],home:"south_pm",book:"South"},
 {role:"POSTMORTEM",roleLabel:"Reviews every exit and writes the lessons",name:"Pecora",sheet:5,look:["fair","auburn","2F7F78","","2B3036"],home:"postmortem",book:"Cross-book"},
 {role:"OPS",roleLabel:"Operations: prices, records, reports",name:"Ledger",sheet:4,look:["light","blond","56B3A8","","2A3340"],home:"ops",book:"Cross-book"},
 // South Research, on the lower floor. `fixed` agents stay at their own desks and never join the core
 // meeting room; `group` is their published roster role; `job` is the second line of their name label.
 {role:"DIRECTOR_RESEARCH",group:"DIRECTOR_RESEARCH",roleLabel:"Director of research, South Research",name:"Laras",sheet:1,look:["tan","black","8F5A2B","",""],home:"dir_research",book:"South",fixed:true},
 {role:"SECTOR_LEAD_ENERGY",group:"SECTOR_LEAD",roleLabel:"Leads the energy desk",job:"Energy",name:"Bayu",sheet:4,look:["warm","black","C46A3D","","3B2F26"],home:"lead_energy",book:"South",fixed:true,compact:true},
 {role:"SECTOR_LEAD_BASIC_MATERIALS",group:"SECTOR_LEAD",roleLabel:"Leads the basic materials desk",job:"Materials",name:"Sekar",sheet:1,look:["tan","black","C46A3D","",""],home:"lead_basic",book:"South",fixed:true,compact:true},
 {role:"SECTOR_LEAD_INDUSTRIALS",group:"SECTOR_LEAD",roleLabel:"Leads the industrials desk",job:"Industrials",name:"Reza",sheet:2,look:["tan","black","B8741A","2F2A26","3A3F4A"],home:"lead_industrials",book:"South",fixed:true,compact:true},
 {role:"SECTOR_LEAD_CONSUMER_NON_CYCLICALS",group:"SECTOR_LEAD",roleLabel:"Leads the consumer staples desk",job:"Staples",name:"Wulan",sheet:5,look:["tan","black","C98A20","","3B2F26"],home:"lead_noncyc",book:"South",fixed:true,compact:true},
 {role:"SECTOR_LEAD_CONSUMER_CYCLICALS",group:"SECTOR_LEAD",roleLabel:"Leads the consumer cyclicals desk",job:"Cyclicals",name:"Adit",sheet:4,look:["tan","black","E0A63A","","3A3F4A"],home:"lead_cyc",book:"South",fixed:true,compact:true},
 {role:"SECTOR_LEAD_HEALTHCARE",group:"SECTOR_LEAD",roleLabel:"Leads the healthcare desk",job:"Healthcare",name:"Nadia",sheet:1,look:["warm","dark","E0A63A","",""],home:"lead_health",book:"South",fixed:true,compact:true},
 {role:"SECTOR_LEAD_FINANCIALS",group:"SECTOR_LEAD",roleLabel:"Leads the financials desk",job:"Financials",name:"Hendra",sheet:3,look:["tan","grey","A8651C","","3A3F4A"],home:"lead_fin",book:"South",fixed:true,compact:true},
 {role:"SECTOR_LEAD_INFRASTRUCTURES",group:"SECTOR_LEAD",roleLabel:"Leads the infrastructure desk",job:"Infrastructure",name:"Tama",sheet:2,look:["warm","black","E0A63A","5B3A1E","3A3F4A"],home:"lead_infra",book:"South",fixed:true,compact:true},
 {role:"SECTOR_LEAD_PROPERTIES",group:"SECTOR_LEAD",roleLabel:"Leads the property desk",job:"Property",name:"Citra",sheet:5,look:["tan","dark","A8651C","","3B2F26"],home:"lead_prop",book:"South",fixed:true,compact:true},
 {role:"SECTOR_LEAD_TECHNOLOGY",group:"SECTOR_LEAD",roleLabel:"Leads the technology desk",job:"Technology",name:"Yoga",sheet:4,look:["warm","dark","8F5A2B","","3A3F4A"],home:"lead_tech",book:"South",fixed:true,compact:true},
 {role:"SECTOR_LEAD_TRANSPORTATION",group:"SECTOR_LEAD",roleLabel:"Leads the transport and logistics desk",job:"Transport",name:"Arif",sheet:2,look:["tan","dark","C46A3D","EFE7D6","3A3F4A"],home:"lead_transport",book:"South",fixed:true,compact:true},
 {role:"COVERAGE_RED_TEAM",group:"COVERAGE_RED_TEAM",roleLabel:"Attacks every report before it is published",job:"Red team",name:"Kirana",sheet:5,look:["tan","black","B8437D","","2B2430"],home:"cov_review",book:"Independent",fixed:true,compact:true},
 {role:"COVERAGE_QC",group:"COVERAGE_QC",roleLabel:"Checks numbers, sources and bias",job:"Quality control",name:"Ratna",sheet:1,look:["tan","dark","8E3765","",""],home:"cov_qc",book:"Independent",fixed:true,compact:true},
 {role:"NEWS_DESK",group:"NEWS_DESK",roleLabel:"Reads the news for South Research",job:"News editor",name:"Lintang",sheet:5,look:["tan","dark","E3B44A","","3B2F26"],home:"news",book:"South",fixed:true,compact:true}
];
// Looks: hair, skin and clothes are recoloured pixel by pixel, so faces stay natural and clothes show
// the desk: blue for the North Book, amber for the South Book, teal for both, plum for the reviewers.
const PARTS={1:{hair:"7E4B29 BE7743 E39F5A F1C084",skin:"BD8068 C5896E E29878 E9A384 FBBF97 FFD8B2",top:"101010 1A1A1A 252525 2B2B2B"},2:{hair:"181616 1B1A19 221E1E 252120 282423 2B2827",skin:"493227 593B2C 5F4132 75503D 84523A 865E4C",shirt:"56110E 741713 8B1A16 A91D18",top:"E1721D E87218 E8741B F67D20",low:"111528 23294D 343D5A 49557E"},3:{hair:"B0A6A3 BFB6B3 DACCC9 E9D7D4 F0E1DE FFF1EF",skin:"8C583F AC6847 B67352 E08D64 FFA77C",top:"4C4C4C BDBDBD D4D4D4 EEEEEE",low:"3C314F 796064 AC9082 D2B48E"},4:{hair:"2F160F 421B19 432415 57351A 69451B",skin:"BD8068 C5896E E29878 E9A384 FBBF97 FFD8B2",top:"4C4C4C BDBDBD D4D4D4 EEEEEE",low:"071C2E 0F406A 114978"},5:{hair:"0E0E0E 131313 202020 282828 303030 373737 414141",skin:"BA917E CF9D86 E1AA91 FCD6C4 FFEDE5 FFF6F2",top:"640026 9F3F31 B24737 E16451",low:"0F0C13 1D1718 2A2320 332C23"}};
const HAIR={black:"231F20",dark:"3A2A22",brown:"6B4226",auburn:"8C4A2A",blond:"C79A55",grey:"B9B6B4",white:"DAD5D2"};
const SKIN={light:"F2C4A6",fair:"E9B08E",tan:"D39A70",warm:"BE8154",brown:"8E5C3E",deep:"5F4132"};
const rgbOf=hex=>[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16));
const luma=c=>.299*c[0]+.587*c[1]+.114*c[2];
function ramp(map,sources,base){             // keep each part's own shading, change its colour
 if(!sources||!base)return;const s=sources.split(" ").map(rgbOf).sort((a,b)=>luma(a)-luma(b)),b=rgbOf(base),mid=luma(s[s.length>>1])+12;
 for(const c of s){const r=(luma(c)+12)/mid,k=r<=1?Math.max(.34,Math.pow(r,.8)):Math.min(.42,(r-1)*.62);map.set((c[0]<<16)|(c[1]<<8)|c[2],b.map(v=>Math.round(r<=1?v*k:v+(255-v)*k)));}
}
function dressed(image,member){              // one recoloured sheet per agent; null where there is no canvas
 const parts=PARTS[member.sheet],look=member.look;if(!parts||!look||!image.width||!document.createElement)return null;
 const canvas=document.createElement("canvas");if(!canvas||typeof canvas.getContext!=="function")return null;
 canvas.width=image.width;canvas.height=image.height;const g=canvas.getContext("2d");if(!g||!g.getImageData)return null;
 const map=new Map();ramp(map,parts.hair,HAIR[look[1]]);ramp(map,parts.skin,SKIN[look[0]]);ramp(map,parts.shirt,look[3]);ramp(map,parts.low,look[4]);ramp(map,parts.top,look[2]);
 g.drawImage(image,0,0);const data=g.getImageData(0,0,canvas.width,canvas.height),p=data.data;
 for(let i=0;i<p.length;i+=4){if(!p[i+3])continue;const c=map.get((p[i]<<16)|(p[i+1]<<8)|p[i+2]);if(c){p[i]=c[0];p[i+1]=c[1];p[i+2]=c[2];}}
 g.putImageData(data,0,0);return canvas;
}
function portraits(looks){                   // the page's portraits come from the same drawings
 if(!document.head||!document.createElement||document.getElementById("crewSprites"))return;let css="";
 for(const member of TEAM){const sheet=looks.get(member.role);if(!sheet)continue;const cell=document.createElement("canvas");cell.width=16;cell.height=32;
  cell.getContext("2d").drawImage(sheet,16,0,16,32,0,0,16,32);css+='.face[data-who="'+member.name+'"],.stand[data-who="'+member.name+'"]{background-image:url('+cell.toDataURL("image/png")+');color:transparent}';}
 if(!css)return;const style=document.createElement("style");style.id="crewSprites";style.textContent=css;document.head.append(style);
}
const CORE_TEAM=TEAM.filter(x=>!x.fixed);
const CREW={
 US_CLOSE:["PM_GLOBAL","OPS"],IDX_PREOPEN:["PM_INDO","RISK_OFFICER","OPS"],IDX_CLOSE:["PM_GLOBAL","PM_INDO","OPS"],
 US_PREOPEN:["PM_GLOBAL","MACRO_FX","RISK_OFFICER","OPS"],IDEATION:["ANALYST_GLOBAL","ANALYST_INDO","OPS"],
 CONSTRUCT:["ANALYST_GLOBAL","ANALYST_INDO","BEAR","JUDGE","RISK_OFFICER","PM_GLOBAL","PM_INDO","OPS"],
 WEEKLY_DEEP:"ALL",MONTHLY_IC:"ALL"
};
const POINTS={
 north_analyst:[[8,15]],north_pm:[[17,15]],south_analyst:[[72,15]],south_pm:[[81,15]],
 macro_global:[[34,8]],macro_fx:[[53,8]],
 bear:[[10,29]],judge:[[27,29]],risk:[[44,29]],ops:[[62,29]],postmortem:[[79,29]],lobby:[[25,20],[65,20]],
 dir_research:[[8,46]],
 lead_energy:[[22,43]],lead_basic:[[29,43]],lead_industrials:[[36,43]],lead_noncyc:[[43,43]],lead_cyc:[[50,43]],lead_health:[[57,43]],
 lead_fin:[[25,50]],lead_infra:[[32,50]],lead_prop:[[39,50]],lead_tech:[[46,50]],lead_transport:[[53,50]],
 cov_review:[[69,43]],cov_qc:[[69,50]],news:[[81,46]]
};
const MEETING_ROOM={x:27,y:12,w:37,h:8};
const MEETING_SEATS=[[30,15],[36,15],[42,15],[48,15],[54,15],[60,15],[33,18],[39,18],[45,18],[51,18],[57,18]];
const MEETING_TABLE={x:30,y:16,w:31,h:2};
// The rooms of the upper floor follow a decision from left to right: the Bear attacks it, the Judge rules
// on it, Risk checks it, Operations records it and Post-mortems learns from it. A room's colour tells who
// works there: blue the North Book, amber the South Book and South Research, teal those who serve both
// books, plum those who check the others. `wall` is the depth of the back wall in tiles, `door` its opening.
const ZONES=[
 {key:"north",x:2,y:8,w:22,h:12,label:"North Book desk",tone:"north",door:{side:"right",at:6}},
 {key:"macro",x:27,y:1,w:37,h:10,wall:5,label:"Macro desk",tone:"shared",door:{side:"bottom",at:18}},
 {key:"south",x:66,y:8,w:22,h:12,label:"South Book desk",tone:"south",door:{side:"left",at:6}},
 {key:"bear",x:2,y:22,w:17,h:12,wall:3,label:"The Bear",tone:"check",door:{side:"top",at:14}},
 {key:"judge",x:19,y:22,w:17,h:12,wall:3,label:"The Judge",tone:"check",door:{side:"top",at:14}},
 {key:"risk",x:36,y:22,w:18,h:12,wall:3,label:"Risk",tone:"check",door:{side:"top",at:15}},
 {key:"ops",x:54,y:22,w:17,h:12,wall:3,label:"Operations",tone:"shared",door:{side:"top",at:14}},
 {key:"post",x:71,y:22,w:17,h:12,wall:3,label:"Post-mortems",tone:"shared",door:{side:"top",at:14}},
 {key:"dir",x:2,y:38,w:14,h:17,wall:3,label:"Director of research",tone:"south",door:{side:"top",at:11}},
 {key:"bullpen",x:16,y:38,w:48,h:17,wall:3,label:"Sector desks",tone:"south",door:{side:"top",at:45}},
 {key:"review",x:64,y:38,w:12,h:17,wall:3,label:"Report review",tone:"check",door:{side:"top",at:9}},
 {key:"news",x:76,y:38,w:12,h:17,wall:3,label:"News desk",tone:"south",door:{side:"top",at:9}}
];
const ZONE_OF_HOME={north_analyst:"north",north_pm:"north",south_analyst:"south",south_pm:"south",macro_global:"macro",macro_fx:"macro",postmortem:"post",dir_research:"dir",cov_review:"review",cov_qc:"review"};
const zoneTone=home=>{const key=ZONE_OF_HOME[home]||(/^lead_/.test(home)?"bullpen":home),z=ZONES.find(x=>x.key===key);return z?z.tone:"shared";};
const DESKS=TEAM.map((x,i)=>({role:x.role,point:POINTS[x.home][0],tone:zoneTone(x.home),compact:!!x.compact,seed:i*3+1,screens:x.compact?1:/^(PM_|MACRO_|OPS)/.test(x.role)?2:1}));
const ART={bear:["bear","#5B3F33"],judge:["scales","#8A6530"],risk:["shield","#9E3A3A"],ops:["ledger","#2F6E68"],post:["lens","#2F6E68"]};
const TAPE_NAMES={ACWI:"World shares",AGG:"US bonds","^JKSE":"Jakarta index"};
const ROLE_ACTIVITY={ANALYST_GLOBAL:"type",ANALYST_INDO:"type",MACRO_FX:"read",MACRO_GLOBAL:"read",BEAR:"review",JUDGE:"review",RISK_OFFICER:"review",PM_GLOBAL:"read",PM_INDO:"read",POSTMORTEM:"read",OPS:"type"};
const ROLE_NAMES=new Map(TEAM.map(x=>[x.role,x.name]));
const MEMBERS=new Map(TEAM.map(x=>[x.role,x]));
const HUBS=Object.freeze({
 NEW_YORK:Object.freeze({hub:"New York",timeZone:"America/New_York"}),
 LONDON:Object.freeze({hub:"London",timeZone:"Europe/London"}),
 JAKARTA:Object.freeze({hub:"Jakarta",timeZone:"Asia/Jakarta"})
});
const ROLE_HUB=Object.freeze({
 ANALYST_GLOBAL:"NEW_YORK",PM_GLOBAL:"NEW_YORK",MACRO_GLOBAL:"LONDON",MACRO_FX:"LONDON",
 ANALYST_INDO:"JAKARTA",PM_INDO:"JAKARTA",BEAR:"JAKARTA",JUDGE:"JAKARTA",RISK_OFFICER:"JAKARTA",POSTMORTEM:"JAKARTA",OPS:"JAKARTA",
 ...Object.fromEntries(TEAM.filter(x=>x.fixed).map(x=>[x.role,"JAKARTA"]))
});
const HANDOFF_RULES={
 analyst_to_bear:[[/^ANALYST_(GLOBAL|INDO)$/,/^BEAR$/]],
 bear_to_analyst_revision:[[/^BEAR$/,/^ANALYST_(GLOBAL|INDO)$/]],
 analyst_revision_to_judge:[[/^ANALYST_(GLOBAL|INDO)$/,/^JUDGE$/]],
 judge_to_risk:[[/^JUDGE$/,/^RISK_OFFICER$/]],
 risk_to_pm:[[/^RISK_OFFICER$/,/^PM_(GLOBAL|INDO)$/]],
 pm_to_ops:[[/^PM_(GLOBAL|INDO)$/,/^OPS$/]],
 ops_to_postmortem:[[/^OPS$/,/^POSTMORTEM$/]]
};
const STATUS_VALUES=new Set(["running","complete","skipped","degraded","failed","blocked","scheduled","unknown"]);
const FAILURE_STATUS=new Set(["degraded","failed","blocked"]);

const norm=s=>String(s==null?"":s).trim().toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"");
const cap=s=>String(s||"").replace(/_/g," ").replace(/\b\w/g,c=>c.toUpperCase());
function wibDate(d){if(!(d instanceof Date)||!Number.isFinite(d.getTime()))return "time unavailable";try{return new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Jakarta",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",hour12:false}).format(d);}catch(_){return "time unavailable";}}
function wibTime(d){const mins=Math.round(wibParts(d).hm*60);return String(Math.floor(mins/60)).padStart(2,"0")+":"+String(mins%60).padStart(2,"0");}
function wibWhen(d,now){                     // "today at 16:00", "tomorrow at 08:45", "Mon 28 Dec at 08:45", all Jakarta time
 if(!(d instanceof Date)||!Number.isFinite(d.getTime()))return "";const a=wibParts(d),b=wibParts(now),days=Math.round((Date.UTC(a.y,a.m,a.date)-Date.UTC(b.y,b.m,b.date))/86400000),mins=Math.round(a.hm*60),hm=String(Math.floor(mins/60)).padStart(2,"0")+":"+String(mins%60).padStart(2,"0");
 return (days===0?"today":days===1?"tomorrow":["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][a.dow]+" "+a.date+" "+["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][a.m])+" at "+hm;
}
function finiteNumber(value){const n=Number(value);return Number.isFinite(n)?n:null;}
function tapeValue(value){
 const n=finiteNumber(value);if(n==null)return null;const digits=Math.abs(n)<10?4:Math.abs(n)<1000?2:0;
 return n.toLocaleString("en-US",{minimumFractionDigits:digits,maximumFractionDigits:digits});
}
function signed(value,suffix){const n=finiteNumber(value);if(n==null)return null;return (n>=0?"+":"")+n.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})+(suffix||"");}
function normalizeMarketTape(raw){
 const validStatus=new Set(["ok","partial","unavailable"]),status=validStatus.has(raw&&raw.status)?raw.status:"unavailable",generatedAt=String((raw&&raw.generated_at)||"");
 const instruments=Array.isArray(raw&&raw.instruments)?raw.instruments.slice(0,12):[];
 const items=instruments.map((item,index)=>{
  const value=tapeValue(item&&item.value),changePct=signed(item&&item.change_pct,"%"),change=changePct||signed(item&&item.change,""),available=!!(item&&item.available!==false&&value!=null);
  return {index,symbol:String((item&&item.symbol)||"MARKET").slice(0,14),label:String((item&&item.label)||"").slice(0,36),value,change,asof:String((item&&item.asof)||""),source:String((item&&item.source)||"").slice(0,48),stale:!!(item&&item.stale),available};
 });
 return {status,generatedAt,notice:String((raw&&raw.notice)||"").slice(0,180),items,available:items.filter(x=>x.available)};
}
const MARKET_MAX_AGE_MS=4*86400000;
function marketItemStale(item,when,made){const seen=Date.parse(made||item&&item.asof||"");return !!(item&&item.stale)||(Number.isFinite(seen)&&when.getTime()-seen>MARKET_MAX_AGE_MS);}      // the feed counts the trading days; only a feed nobody has renewed is judged here
function marketObservedLabel(value){if(/^\d{4}-\d{2}-\d{2}$/.test(String(value||"")))try{return new Intl.DateTimeFormat("en-GB",{timeZone:"UTC",day:"2-digit",month:"short",year:"numeric"}).format(new Date(value));}catch(_){}const date=new Date(value);return wibDate(date);}
function dayOk(days,dow,date){const value=String(days||"").toLowerCase().replace(/[^a-z]+/g," ").trim();if(value==="mon fri"||value==="monday friday")return dow>=1&&dow<=5;if(value==="tue sat"||value==="tuesday saturday")return dow>=2&&dow<=6;if(value==="mon wed fri"||value==="monday wednesday friday")return dow===1||dow===3||dow===5;if(value==="sat"||value==="saturday")return dow===6;if(value==="first sat"||value==="first saturday")return dow===6&&date<=7;if(value==="daily"||value==="every day")return true;return false;}
function wibParts(now){const d=new Date(now.getTime()+7*3600000);return {y:d.getUTCFullYear(),m:d.getUTCMonth(),date:d.getUTCDate(),dow:d.getUTCDay(),hm:d.getUTCHours()+d.getUTCMinutes()/60};}
function safeDeskClock(role){return {role:String(role||"").toUpperCase(),hub:"Unassigned",timeZone:null,weekday:"",deskTime:"--:--",phase:"working",phaseLabel:"Working at the desk (illustrative)",working:true,illustrative:true};}
function zonedDeskParts(when,timeZone){
 try{const parts=new Intl.DateTimeFormat("en-US",{timeZone,weekday:"short",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(when),values={};for(const part of parts)if(part.type!=="literal")values[part.type]=part.value;let hour=Number(values.hour);if(hour===24)hour=0;const minute=Number(values.minute);if(!Number.isInteger(hour)||!Number.isInteger(minute))return null;return {weekday:values.weekday||"",hour,minute,minutes:hour*60+minute,deskTime:String(hour).padStart(2,"0")+":"+String(minute).padStart(2,"0")};}catch(_){return null;}
}
function deskClockAt(role,when){
 const key=String(role||"").toUpperCase(),hubKey=ROLE_HUB[key],profile=HUBS[hubKey],date=when instanceof Date?when:new Date(when);if(!profile||!Number.isFinite(date.getTime()))return safeDeskClock(key);
 const p=zonedDeskParts(date,profile.timeZone);if(!p)return safeDeskClock(key);
 return {role:key,hub:profile.hub,timeZone:profile.timeZone,weekday:p.weekday,deskTime:p.deskTime,phase:"working",phaseLabel:"Working at the desk (illustrative)",working:true,illustrative:true};
}
const PUBLIC_SESSIONS={US_CLOSE:"North close review",IDX_PREOPEN:"South pre-open review",IDX_CLOSE:"South close review",US_PREOPEN:"North pre-open review",IDEATION:"Idea research",CONSTRUCT:"Thesis construction",WEEKLY_DEEP:"Weekly deep research",MONTHLY_IC:"Monthly investment review"};
function sessionKey(session){const raw=String(session||""),upper=raw.toUpperCase();if(CREW[upper])return upper;for(const key of Object.keys(PUBLIC_SESSIONS))if(PUBLIC_SESSIONS[key]===raw)return key;return "";}
function explicitMeetingParticipants(entry){
 const source=entry&&(entry.participant_roles||entry.participants||entry.roles),raw=Array.isArray(source)?source:typeof source==="string"?source.split(/[;,]/):[],wanted=new Set();
 for(const value of raw){const role=String(value||"").trim().toUpperCase();if(role==="ALL")for(const member of CORE_TEAM)wanted.add(member.role);else if(ROLE_NAMES.has(role))wanted.add(role);}
 return CORE_TEAM.map(member=>member.role).filter(role=>wanted.has(role)).slice(0,MEETING_SEATS.length);
}
function publishedMeetingDuration(entry){const configured=Number(entry&&entry.meeting_minutes);return Number.isFinite(configured)&&configured>0?Math.min(180,configured):null;}
function validMeetingTime(value){const match=String(value).match(/^(\d{1,2}):(\d{2})$/);return !!match&&Number(match[1])<=23&&Number(match[2])<=59;}
function validScheduleEntry(entry){
 const key=sessionKey(entry&&entry.session),times=Array.isArray(entry&&entry.times_wib)?entry.times_wib:[];
 const validDays=[0,1,2,3,4,5,6].some(dow=>dayOk(entry&&entry.days,dow,dow===6?1:8));
 return !!(key&&publishedMeetingDuration(entry)&&explicitMeetingParticipants(entry).length&&validDays&&times.some(validMeetingTime));
}
function scheduleRows(structure){return Array.isArray(structure&&structure.schedule)?structure.schedule:[];}
function closedOn(entry,p){const days=entry&&entry.closed_on;return Array.isArray(days)&&days.includes(p.y+"-"+String(p.m+1).padStart(2,"0")+"-"+String(p.date).padStart(2,"0"));}
function scheduleMeetingAt(structure,when){
 const now=when instanceof Date?when:new Date(when),inactive={active:false,session:null,key:null,participantRoles:[],meetingMinutes:null,startsAt:null,endsAt:null,source:"schedule"};if(!Number.isFinite(now.getTime()))return inactive;
 const p=wibParts(now),matches=[];for(const entry of scheduleRows(structure)){if(!validScheduleEntry(entry))continue;const key=sessionKey(entry.session),minutes=publishedMeetingDuration(entry),participants=explicitMeetingParticipants(entry);if(!dayOk(entry.days,p.dow,p.date)||closedOn(entry,p))continue;for(const value of entry.times_wib||[]){const parts=String(value).match(/^(\d{1,2}):(\d{2})$/);if(!parts)continue;const hour=Number(parts[1]),minute=Number(parts[2]);if(hour>23||minute>59)continue;const start=new Date(Date.UTC(p.y,p.m,p.date,hour-7,minute)),end=new Date(start.getTime()+minutes*60000);if(now>=start&&now<end)matches.push({active:true,session:PUBLIC_SESSIONS[key],key,participantRoles:participants,meetingMinutes:minutes,startsAt:start.toISOString(),endsAt:end.toISOString(),source:"schedule"});}}
 matches.sort((a,b)=>String(b.startsAt).localeCompare(String(a.startsAt)));return matches[0]||inactive;
}
function activeMeetingAt(structure,state,when){
 void state;return scheduleMeetingAt(structure,when);
}
function sessionWindow(structure,now){const meeting=scheduleMeetingAt(structure,now);return meeting.active?meeting.session:null;}
function scheduleInstant(parts,value){const match=String(value).match(/^(\d{1,2}):(\d{2})$/);if(!match)return null;const hour=Number(match[1]),minute=Number(match[2]);if(hour>23||minute>59)return null;return new Date(Date.UTC(parts.y,parts.m,parts.date,hour-7,minute));}
function nextSession(structure,now){
 const schedule=scheduleRows(structure);
 for(let add=0;add<9;add++){
  const p=wibParts(new Date(now.getTime()+add*86400000));
  const choices=[];
  for(const job of schedule){
   if(!validScheduleEntry(job))continue;const key=sessionKey(job.session);if(!dayOk(job.days,p.dow,p.date)||closedOn(job,p))continue;
   for(const t of job.times_wib||[]){const at=scheduleInstant(p,t);if(at&&at>now)choices.push({session:PUBLIC_SESSIONS[key],scheduled_for:at.toISOString()});}
  }
  choices.sort((a,b)=>String(a.scheduled_for).localeCompare(String(b.scheduled_for)));if(choices.length)return choices[0];
 }
 return null;
}
function resolvedNextSession(rawNext,structure,now){
 const scheduledFor=new Date(rawNext&&rawNext.scheduled_for),key=sessionKey(rawNext&&rawNext.session);
 if(key&&Number.isFinite(scheduledFor.getTime())&&scheduledFor>now&&!(rawNext&&rawNext.exchange_closed===true)){
  return {session:PUBLIC_SESSIONS[key],scheduled_for:scheduledFor.toISOString()};
 }
 return nextSession(structure,now);
}
function publicSessionLabel(session){const raw=String(session||"");return PUBLIC_SESSIONS[raw.toUpperCase()]||raw||"Scheduled review";}
function nextSessionFor(structure,now,role){ // the next session this agent takes part in
 for(let add=0;add<9;add++){const p=wibParts(new Date(now.getTime()+add*86400000)),choices=[];
  for(const job of scheduleRows(structure)){if(!validScheduleEntry(job)||!dayOk(job.days,p.dow,p.date)||closedOn(job,p)||!explicitMeetingParticipants(job).includes(role))continue;for(const value of job.times_wib||[]){const at=scheduleInstant(p,value);if(at&&at>now)choices.push({session:publicSessionLabel(sessionKey(job.session)),at});}}
  choices.sort((a,b)=>a.at-b.at);if(choices.length)return choices[0];}
 return null;
}
function resolveStation(raw,role,book){
 const fixed=TEAM.find(x=>x.role===role&&x.fixed);if(fixed)return fixed.home;
 const s=norm(raw),b=norm(book);
 if(/bear|red_team|attack/.test(s))return "bear";
 if(/judge|glass_ic|investment_committee|(^|_)ic($|_)/.test(s))return "judge";
 if(/risk|voss/.test(s))return "risk";
 if(/ops|fill|ledger|execution/.test(s))return "ops";
 if(/post|archive|pecora|lesson/.test(s))return "postmortem";
 if(/macro_global|severin/.test(s))return "macro_global";
 if(/macro|fx|ferrand|market_wall/.test(s))return role==="MACRO_GLOBAL"?"macro_global":"macro_fx";
 if(/south|indo/.test(s)||b==="south"||b==="indo")return /pm/.test(s)||role==="PM_INDO"?"south_pm":"south_analyst";
 if(/north|global/.test(s)||b==="north"||b==="global")return /pm/.test(s)||role==="PM_GLOBAL"?"north_pm":"north_analyst";
 const t=TEAM.find(x=>x.role===role);return t?t.home:"lobby";
}
function activityOf(state,activity){
 const s=norm(state+" "+activity);
 if(/blocked|pending|queue/.test(s))return "wait";
 if(/walk|moving|handoff|transit/.test(s))return "walk";
 if(/review|attack|judge|judgment|risk|challenge|debate|control|portfolio_management/.test(s))return "review";
 if(/read|research|filing|source|monitor|watch|macro_context|market_data|briefing/.test(s))return "read";
 if(/type|write|draft|edit|process|fill|work|active|operation|report|publish|quality_control|portfolio_mark|diagnostic/.test(s))return "type";
 if(/wait/.test(s))return "wait";
 return "idle";
}
function statusOf(raw,stage,orchestrator){
 let status=norm(raw&&raw.status)||"unknown",phase=norm(raw&&raw.phase),orch=norm(orchestrator&&orchestrator.state);
 if(stage==="failed")status="failed";
 else if(phase==="blocked"||orch==="blocked")status="blocked";
 else if(["error","failure","timeout","unresolved","integrity_mismatch","venv_missing"].includes(status))status="failed";
 if(!STATUS_VALUES.has(status))status="unknown";
 return status;
}
function validHandoff(value){
 if(!value||typeof value!=="object")return null;
 const kind=norm(value.kind),from=String(value.from_role||"").toUpperCase(),to=String(value.to_role||"").toUpperCase(),book=String(value.book||"").toUpperCase();
 const rules=HANDOFF_RULES[kind];
 const crossBook=kind==="ops_to_postmortem"&&book==="SHARED";
 if(!rules||!ROLE_NAMES.has(from)||!ROLE_NAMES.has(to)||(!crossBook&&!["GLOBAL","INDO"].includes(book))||!rules.some(([a,b])=>a.test(from)&&b.test(to)))return null;
 if((from.includes("GLOBAL")||to.includes("GLOBAL"))&&book!=="GLOBAL")return null;
 if((from.includes("INDO")||to.includes("INDO"))&&book!=="INDO")return null;
 return {kind,fromRole:from,toRole:to,book,fromName:ROLE_NAMES.get(from),toName:ROLE_NAMES.get(to)};
}
function normalizeState(raw,roster,summary,structure,at){
 const now=at instanceof Date&&Number.isFinite(at.getTime())?at:new Date(),rawAgents=Array.isArray(raw&&raw.agents)?raw.agents.filter(a=>a&&typeof a==="object"):[],byRole=new Map(rawAgents.map(a=>[String(a.role||a.id||"").toUpperCase(),a]));
 let provenance=norm(raw&&raw.provenance),session=raw&&raw.session,phase=(raw&&raw.phase_label)||(raw&&raw.phase),next=raw&&raw.next_session;
 if(!["live","last_observed","scheduled"].includes(provenance))provenance="scheduled";
 if(provenance==="live"){
  const expiry=new Date(raw&&raw.expires_at);
  if(!Number.isFinite(expiry.getTime())||expiry<=now)provenance="last_observed";
 }
 if(!raw||!Array.isArray(raw.agents)){
  session=sessionWindow(structure,now);phase=session?"Scheduled session window":"Between scheduled sessions";next=nextSession(structure,now);provenance="scheduled";
 }
 const rosterRows=Array.isArray(roster&&roster.roster)?roster.roster.filter(x=>x&&typeof x==="object"):[],rosterMap=new Map(rosterRows.map(x=>[x.role,x]));
 const crew=CREW[sessionKey(session)],active=role=>crew==="ALL"||(Array.isArray(crew)&&crew.includes(role));
 const rosterGroups=new Set(rosterRows.map(x=>String(x.role||"").toUpperCase()));
 const team=TEAM.filter(base=>!base.fixed||!rosterRows.length||rosterGroups.has(base.group));
 const agents=team.map((base,i)=>{
  const a=byRole.get(base.role)||{},r=rosterMap.get(base.role)||{};
  const fallbackActive=!!active(base.role),act=Array.isArray(raw&&raw.agents)?activityOf(a.state,a.activity):(fallbackActive?ROLE_ACTIVITY[base.role]:"idle");
  const bookId=String(a.book||base.book),book=bookId==="GLOBAL"?"North":bookId==="INDO"?"South":bookId==="SHARED"?"Cross-book":bookId==="INDEPENDENT"?"Independent":bookId;
  const state=norm(a.state)||(provenance==="scheduled"?"scheduled":"off_desk"),observedWork=provenance==="live"&&byRole.has(base.role)&&!["off_desk","idle","rest","resting","sleep","sleeping","scheduled","inactive"].includes(state)&&["type","read","review","walk"].includes(act);
  return Object.assign({},base,{index:i,name:String(a.name||r.persona||base.name),title:String(a.title||r.title||base.role),activity:act,activityLabel:String(a.activity||cap(act)),state,stateLabel:cap(state),station:resolveStation(a.station,base.role,bookId),homeStation:resolveStation(a.home_station,base.role,bookId),bookId,book,observedWork});
 });
 const observed=(raw&&raw.observed_at)||(raw&&raw.asof)||null,expires=raw&&raw.expires_at,stage=norm(raw&&raw.stage)||"unknown",stageObserved=!!(raw&&raw.stage_observed),orchestrator=(raw&&raw.orchestrator&&typeof raw.orchestrator==="object")?raw.orchestrator:{};
 const status=raw?statusOf(raw,stage,orchestrator):"scheduled",handoffValue=provenance==="scheduled"?null:validHandoff(raw&&raw.handoff),handoff=handoffValue?Object.assign(handoffValue,{active:provenance==="live"&&stageObserved}):null;
 let stageLabel=String((raw&&raw.stage_label)||cap(stage));
 if(FAILURE_STATUS.has(status)){const outcome=status==="degraded"?"Session degraded":status==="blocked"?"Session blocked":"Session failed";if(/complete|done/i.test(String(phase||"")))phase=outcome;if(/complete|done/i.test(stageLabel))stageLabel=outcome;}
 let detail="The scene follows the published timetable.";
 if(provenance==="live")detail=expires?"Reported by the desk, valid until "+wibDate(new Date(expires))+".":"Reported by the desk.";
 if(provenance==="last_observed")detail=observed?"The desk last reported on "+wibDate(new Date(observed))+", Jakarta time.":"The desk has not said when it last reported.";
 if(FAILURE_STATUS.has(status))detail+=" Outcome: "+status+".";
 return {provenance,session:session||"No session",phase:phase||"Desk state",status,observed,next:resolvedNextSession(next,structure,now),detail,stage,stageLabel,stageObserved,handoff,orchestrator,agents};
}

function findPath(sc,sr,ec,er,blocked){
 if(sc===ec&&sr===er)return[];const key=(c,r)=>c+","+r,seen=new Set([key(sc,sr)]),parent=new Map(),q=[[sc,sr]],dirs=[[0,-1],[0,1],[-1,0],[1,0]];
 while(q.length){const [c,r]=q.shift();if(c===ec&&r===er){const out=[];let k=key(c,r);while(k!==key(sc,sr)){const z=k.split(",").map(Number);out.unshift(z);k=parent.get(k);}return out;}
  for(const [dc,dr] of dirs){const nc=c+dc,nr=r+dr,nk=key(nc,nr);if(nc<1||nr<2||nc>=COLS-1||nr>=ROWS-1||seen.has(nk)||blocked.has(nk))continue;seen.add(nk);parent.set(nk,key(c,r));q.push([nc,nr]);}}
 return[];
}

// ---- colours: one set for each of the page's two themes; wall screens stay dark in both ----
const NIGHT={id:"night",out:"#0A212B",edge:"#2B5767",wall:"#143645",wallLow:"#0F2C38",floor:"#0C2630",floorLine:"rgba(0,0,0,.2)",
 ink:"#E9F2F5",ink2:"#C4D6DD",muted:"#93AEBA",wood:"#7E6043",woodLight:"#A07D56",woodDark:"#4C3A29",metal:"#3E5B69",metalDark:"#1A323D",chair:"#2C4F5F",paper:"#DCE6E8",
 leaf:["#1F6B4A","#2B8560","#3E9F77"],pot:"#8A5B3C",shade:"rgba(0,0,0,.3)",glass:"rgba(134,198,245,.3)",glassFill:"rgba(134,198,245,.05)",plate:"rgba(6,24,32,.94)",
 tone:{north:{line:"#4A9FE3",carpet:"#0F3148",weave:"#123750",text:"#8CC7F5"},south:{line:"#C98A20",carpet:"#302B1C",weave:"#373121",text:"#F3B84B"},
  shared:{line:"#3FA399",carpet:"#0E3836",weave:"#123F3C",text:"#83D3CA"},check:{line:"#C9528F",carpet:"#2E2338",weave:"#352940",text:"#F28ABB"}},
 sky:{day:["#2C6178","#75A5B1"],dusk:["#2C3557","#B26A4C"],night:["#050F17","#12303F"]},city:{day:["#1E4655","#28586A"],dusk:["#141D30","#1C2740"],night:["#0A1E2A","#0E2735"]},lit:{day:"#4F8091",dusk:"#E0AE57",night:"#D9A44A"}};
const DAY={id:"day",out:"#F1F6F8",edge:"#86A2AF",wall:"#E4EDF1",wallLow:"#D2DFE5",floor:"#DAE5EA",floorLine:"rgba(8,34,45,.06)",
 ink:"#08222D",ink2:"#24434F",muted:"#48636F",wood:"#B58E63",woodLight:"#CFAC82",woodDark:"#8A6844",metal:"#8FA8B3",metalDark:"#5C7884",chair:"#5C7884",paper:"#FFFFFF",
 leaf:["#2F7F59","#3F9A70","#58B287"],pot:"#A66E48",shade:"rgba(8,34,45,.14)",glass:"rgba(21,101,168,.35)",glassFill:"rgba(21,101,168,.05)",plate:"rgba(255,255,255,.96)",
 tone:{north:{line:"#1565A8",carpet:"#CBDFEE",weave:"#C2D8EA",text:"#1565A8"},south:{line:"#C27A0A",carpet:"#F2E4C6",weave:"#EDDCB9",text:"#8F5600"},
  shared:{line:"#2C8079",carpet:"#CAE3DF",weave:"#C0DCD7",text:"#1F6A63"},check:{line:"#A01F6B",carpet:"#EBD7E3",weave:"#E5CDDB",text:"#A01F6B"}},
 sky:{day:["#8FC4DA","#E2F0F4"],dusk:["#7E7FAB","#F0B48E"],night:["#17313F","#315567"]},city:{day:["#7FA5B5","#9ABCC9"],dusk:["#575B7E","#696D91"],night:["#0F2531","#173341"]},lit:{day:"#D3E6EC",dusk:"#FFD98F",night:"#F2C566"}};
const BOARD={face:"#071A22",edge:"#2B5767",line:"#1B3B49",ink:"#E9F2F5",muted:"#93AEBA",up:"#4FC98F",down:"#FF8172",north:"#4A9FE3",south:"#C98A20",shared:"#3FA399",check:"#D9609A",bench:"#7D98A5"};
function themeColours(){const root=document.documentElement,theme=root&&root.getAttribute&&root.getAttribute("data-theme");return theme==="day"?DAY:NIGHT;}
const FACE='"Six South Condensed","Arial Narrow","Roboto Condensed",Arial,sans-serif';
const MINUS="\u2212";
const pct=value=>{const n=finiteNumber(value);return n==null?null:(n<0?MINUS:"+")+Math.abs(n).toFixed(2)+"%";};
// Small drawings for the picture frames: '#' the frame's colour, '+' paper, 'o' dark.
const PICTURES={
 bear:[".###.......###.","#####.....#####","##.#########.##",".#############.","..###########..","..##o#####o##..","..###########..","..####+++####..","..###+ooo+###..","..###++o++###..","...###+++###...","....#######....",".....#####....."],
 scales:[".......#.......","......###......","..###########..","..#....#....#..",".#.#...#...#.#.",".#.#...#...#.#.","#...#..#..#...#","#####..#..#####",".###...#...###.",".......#.......",".......#.......",".....#####.....","...#########..."],
 shield:["######.######","#+++++#+++++#","#+++++#+++++#","#+++++#+++++#","#+++++#+++++#","#############","#+++++#+++++#",".#++++#++++#.",".#++++#++++#.","..#+++#+++#..","...##+#+##...",".....###.....","......#......"],
 lens:["...#####......","..#+++++#.....",".#+++++++#....","#+++++++++#...","#+++++++++#...","#+++++++++#...",".#+++++++#....","..#+++++#.....","...#######....",".........###..","..........###.","...........###","............#."],
 ledger:["...............",".#####...#####.","#+++++#.#+++++#","#+ooo++#++ooo+#","#++++++#++++++#","#+ooo++#++ooo+#","#++++++#++++++#","#+ooo++#++ooo+#","#++++++#++++++#","##+++++#+++++##","..#####.#####..",".......#.......","..............."]
};

class Floor{
 constructor(){
 this.canvas=document.getElementById("officeCanvas");if(!this.canvas)return;
  this.dpr=(window.devicePixelRatio||1)>=1.5?2:1.5;this.canvas.width=W*this.dpr;this.canvas.height=H*this.dpr;
  this.ctx=this.canvas.getContext("2d");this.ctx.imageSmoothingEnabled=false;this.images=[];this.agents=[];this.blocked=new Set();this.buildCollision();this.last=0;this.raf=0;
  this.meeting={active:false,session:null,key:null,participantRoles:[],meetingMinutes:null,startsAt:null,endsAt:null,source:"schedule"};this.meetingSignature="";this.meetingExit=null;this.nowOverride=null;this.meetingTimer=0;
  this.facts={};this.books={};this.boardKey="";this.fontsReady=false;this.officeClocks=null;
  this.motionQuery=window.matchMedia("(prefers-reduced-motion: reduce)");this.reduced=this.motionQuery.matches;this.ready=false;
  const page=document.getElementById("view-desk");this.routeVisible=!page||page.style.display!=="none";this.intersecting=!("IntersectionObserver" in window);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)this.refreshMeeting(true);this.ensureLoop();});
  if("IntersectionObserver" in window){this.observer=new IntersectionObserver(entries=>{this.intersecting=entries.some(e=>e.target===this.canvas&&e.isIntersecting);this.ensureLoop();},{threshold:.01});this.observer.observe(this.canvas);}
  else{const check=()=>{const r=this.canvas.getBoundingClientRect();this.intersecting=r.bottom>0&&r.right>0&&r.top<window.innerHeight&&r.left<window.innerWidth;this.ensureLoop();};window.addEventListener("scroll",check,{passive:true});window.addEventListener("resize",check);check();}
  const motionChanged=e=>{this.reduced=e.matches;if(this.reduced)this.snapAll();this.updateMeetingStatus();this.ensureLoop();};
  if(this.motionQuery.addEventListener)this.motionQuery.addEventListener("change",motionChanged);else this.motionQuery.addListener(motionChanged);
  if(document.fonts&&document.fonts.load)Promise.all(["400 12px ","500 13px ","600 14px "].map(size=>document.fonts.load(size+'"Six South Condensed"'))).then(()=>{this.fontsReady=true;if(this.ready)this.draw();}).catch(()=>{});
  if(typeof MutationObserver==="function"&&document.documentElement)new MutationObserver(()=>{if(this.ready)this.draw();}).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
  this.wireTip();this.loadSprites();
 }
 buildCollision(){
  const add=(c,r)=>this.blocked.add(c+","+r),del=(c,r)=>this.blocked.delete(c+","+r);
  for(const z of ZONES){
   const depth=z.wall||1,gate=z.door;for(let c=z.x;c<z.x+z.w;c++){for(let r=z.y;r<z.y+depth;r++)add(c,r);add(c,z.y+z.h-1);}for(let r=z.y;r<z.y+z.h;r++){add(z.x,r);add(z.x+z.w-1,r);}
   for(let k=0;k<2;k++){if(gate.side==="top")for(let r=z.y;r<z.y+depth;r++)del(z.x+gate.at+k,r);else if(gate.side==="bottom")del(z.x+gate.at+k,z.y+z.h-1);else del(gate.side==="left"?z.x:z.x+z.w-1,z.y+gate.at+k);}
  }
  for(const desk of DESKS){const [c,r]=desk.point;for(let k=-2;k<=2;k++)add(c+k,r+1);add(c-2,r);add(c+2,r);}
  const room=MEETING_ROOM,left=room.x,right=room.x+room.w-1,top=room.y,bottom=room.y+room.h-1,doorRow=room.y+Math.floor(room.h/2),doorCol=room.x+Math.floor(room.w/2);
  for(let col=left;col<=right;col++){add(col,top);add(col,bottom);}for(let row=top;row<=bottom;row++){add(left,row);add(right,row);}
  for(let offset=-1;offset<=1;offset++){del(left,doorRow+offset);del(right,doorRow+offset);del(doorCol+offset,top);del(doorCol+offset,bottom);}
  for(let col=MEETING_TABLE.x;col<MEETING_TABLE.x+MEETING_TABLE.w;col++)for(let row=MEETING_TABLE.y;row<MEETING_TABLE.y+MEETING_TABLE.h;row++)add(col,row);
 }
 loadSprites(){Promise.all(SHEETS.map(src=>new Promise((ok,bad)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=bad;im.src="data:image/png;base64,"+src;}))).then(imgs=>{this.images=imgs;this.looks=new Map();try{for(const member of TEAM){const sheet=dressed(imgs[member.sheet],member);if(sheet)this.looks.set(member.role,sheet);}portraits(this.looks);}catch(_){/* the plain sheets still work */}this.ready=true;const loading=document.getElementById("officeLoading");if(loading)loading.hidden=true;this.sync();this.ensureLoop();}).catch(()=>{const loading=document.getElementById("officeLoading");if(loading)loading.textContent="The drawing could not load. The roster below still works.";this.draw();});}
 update(args){this.args=args||{};this.nowOverride=this.args.now==null?null:this.args.now;const at=this.currentTime();this.state=normalizeState(this.args.state,this.args.roster,this.args.summary,this.args.structure,at);this.marketTape=normalizeMarketTape(this.args.marketTape);this.readBoards();this.refreshMeeting(true);if(this.ready)this.sync();this.updateMeta();this.updateA11y();this.ensureRefreshTimer();}
 readBoards(){                                // everything written on the walls comes from the page's published figures
  const summary=this.args.summary,books=summary&&summary.books;this.books=books&&typeof books==="object"&&!Array.isArray(books)?books:{};this.facts=this.args.facts&&typeof this.args.facts==="object"?this.args.facts:{};
  const start=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(summary&&summary.inception||""));this.since=start?Number(start[3])+" "+["January","February","March","April","May","June","July","August","September","October","November","December"][Number(start[2])-1]:"";
  this.boardKey=JSON.stringify([this.facts,this.since,this.state.agents.map(a=>a.name),this.marketTape.items.map(x=>[x.value,x.change]),["GLOBAL","INDO"].map(k=>{const b=this.books[k]||{};return [b.since_inception_pct,b.bench_since_inception_pct,b.drawdown_pct];})]);
 }
 sync(){
  if(!this.state)return;const old=new Map(this.agents.map(a=>[a.role,a]));
  this.agents=this.state.agents.map((d,i)=>{let a=old.get(d.role),isNew=!a;if(!a){const homes=POINTS[d.homeStation]||POINTS[d.home]||POINTS.lobby,spawn=homes[i%homes.length];a=Object.assign({},d,{col:spawn[0],row:spawn[1],x:0,y:0,path:[],progress:0,dir:"down",frame:0,frameTime:0,meetingAssigned:false,returningMeeting:false});}else Object.assign(a,d);this.routeAgent(a,i,isNew);a.x=(a.col+.5)*TILE;a.y=(a.row+.5)*TILE;return a;});
  this.updateMeta();this.updateMeetingStatus();this.updateA11y();this.ensureLoop();
 }
 currentTime(){const value=this.nowOverride==null?new Date():new Date(this.nowOverride);return Number.isFinite(value.getTime())?value:new Date();}
 refreshMeeting(force){
  if(!this.state)return;const at=this.currentTime();this.officeNow=at;const raw=this.args&&this.args.state,expiry=new Date(raw&&raw.expires_at),expiredBoundary=this.state.provenance==="live"&&Number.isFinite(expiry.getTime())&&expiry<=at;if(expiredBoundary)this.state=normalizeState(raw,this.args&&this.args.roster,this.args&&this.args.summary,this.args&&this.args.structure,at);else this.state.next=resolvedNextSession(this.state.next,this.args&&this.args.structure,at);
  const next=activeMeetingAt(this.args&&this.args.structure,this.state,at),deskTimes=TEAM.map(member=>{const desk=deskClockAt(member.role,at);return member.role+":"+desk.deskTime;}).join(","),signature=[next.active,next.key,next.startsAt,next.endsAt,next.source,next.participantRoles.join(","),deskTimes].join("|");if(!force&&!expiredBoundary&&signature===this.meetingSignature)return;
  const previous=this.meeting;if(previous&&previous.active&&!next.active)this.meetingExit={session:previous.session,participantRoles:[...previous.participantRoles]};else if(next.active)this.meetingExit=null;this.meeting=next;this.meetingSignature=signature;
  if(this.agents.length){if(expiredBoundary)this.sync();else this.routeAgents();}this.updateMeta();this.updateMeetingStatus();this.updateA11y();this.ensureLoop();
 }
 targetPlan(agent,index){
  const at=this.officeNow||this.currentTime(),lifecycle=deskClockAt(agent.role,at),meetingIndex=this.meeting&&this.meeting.active?this.meeting.participantRoles.indexOf(agent.role):-1;if(meetingIndex>=0)return {target:MEETING_SEATS[meetingIndex%MEETING_SEATS.length],meeting:true,handoff:false,meetingIndex,lifecycle,dutyPhase:"meeting",motion:true,routinePlace:"meeting room"};
  const desks=POINTS[agent.home]||POINTS.lobby,desk=desks[index%desks.length],observed=this.state&&this.state.provenance==="live"&&agent.observedWork;
  return {target:desk,meeting:false,handoff:false,meetingIndex:-1,lifecycle,dutyPhase:observed?"observed_working":"working",motion:false,routinePlace:"coverage desk"};
 }
 routeAgent(agent,index,isNew){
  const wasMeeting=!!agent.meetingAssigned,wasReturning=!!agent.returningMeeting,plan=this.targetPlan(agent,index),departing=wasMeeting&&!plan.meeting&&!plan.handoff,returning=(departing||wasReturning)&&!plan.meeting&&!plan.handoff,targetChanged=!agent.target||agent.target[0]!==plan.target[0]||agent.target[1]!==plan.target[1];agent.meetingAssigned=plan.meeting;agent.returningMeeting=returning;agent.handoffMove=plan.handoff;agent.lifecycle=plan.lifecycle;agent.dutyPhase=plan.dutyPhase;agent.routinePlace=plan.routinePlace;agent.lifecycleMove=!plan.meeting&&!plan.handoff&&(targetChanged||agent.path.length>0);agent.controlledMove=plan.meeting||plan.handoff||returning||agent.lifecycleMove;agent.target=plan.target;if(targetChanged){agent.waitFrames=0;agent.routeDelay=plan.meeting?(plan.meetingIndex%4)*.18:plan.motion?(index%4)*.13:0;}
  if(isNew&&!plan.meeting&&!plan.handoff&&!plan.motion){agent.col=plan.target[0];agent.row=plan.target[1];agent.path=[];agent.progress=0;agent.lifecycleMove=false;agent.controlledMove=false;return;}
  if(this.reduced){agent.col=plan.target[0];agent.row=plan.target[1];agent.path=[];agent.progress=0;agent.returningMeeting=false;agent.lifecycleMove=false;agent.controlledMove=plan.meeting||plan.handoff;return;}
  if((targetChanged||!agent.path.length)&&(agent.col!==plan.target[0]||agent.row!==plan.target[1])){agent.path=findPath(agent.col,agent.row,plan.target[0],plan.target[1],this.blocked);agent.progress=0;}
  if(!agent.path.length&&agent.col===plan.target[0]&&agent.row===plan.target[1]){agent.lifecycleMove=false;agent.controlledMove=!!(plan.meeting||plan.handoff||returning);}
 }
 routeAgents(){for(let index=0;index<this.agents.length;index++)this.routeAgent(this.agents[index],index,false);this.updateMeetingStatus();}
 updateMeta(){
  const s=this.state,phase=document.getElementById("officePhase"),status=document.getElementById("officeStatus"),next=document.getElementById("officeNext"),handoff=document.getElementById("officeHandoff");
  const failed=FAILURE_STATUS.has(s.status),active=s.status==="running"&&s.provenance==="live",lastObserved=s.provenance==="last_observed";
  const returning=this.agents.filter(a=>a.returningMeeting).length,atDesk=this.agents.filter(a=>["observed_working","working"].includes(a.dutyPhase)&&!a.returningMeeting&&!a.path.length).length,inRoom=this.agents.filter(a=>a.dutyPhase==="meeting").length;
  if(phase)phase.textContent=(inRoom?inRoom+" in the meeting room, "+atDesk+" working at their desks":returning?returning+" returning to desks, "+atDesk+" working":atDesk+" agents working at their desks")+". "+s.detail;
  if(status){let klass="scheduled",label="Scheduled";if(failed){klass=s.status;label=cap(s.status);}else if(active){klass="running";label="In session";}else if(lastObserved){klass="last-seen";label="Last observed";}else if(s.status==="complete"){klass="complete";label="Complete";}else if(s.status==="skipped")label="Skipped";else if(s.status==="unknown")label="Unknown";status.className="office-run-status "+klass;status.textContent=label;}
  if(next){const n=s.next,at=n&&new Date(n.scheduled_for);next.textContent=n&&n.session?publicSessionLabel(n.session)+(n.scheduled_for?", "+wibWhen(at,this.officeNow||this.currentTime())+", Jakarta time":""):"The timetable is not available";}
  if(handoff){const h=s.handoff;handoff.className="office-handoff"+(h&&h.active?" active":"");handoff.textContent=h&&h.active?h.fromName+" has just handed work to "+h.toName+(h.book==="GLOBAL"?" for the North Book.":h.book==="INDO"?" for the South Book.":"."):"";}
  this.updateMarketMeta();
 }
 updateMarketMeta(){
  const a11y=document.getElementById("officeMarketA11y");if(!a11y)return;const now=this.officeNow||this.currentTime(),values=(this.marketTape||normalizeMarketTape(null)).available.map(x=>(x.label||x.symbol)+" "+x.value+(x.change?" ("+x.change+")":"")+(x.asof?", "+marketObservedLabel(x.asof):"")+(marketItemStale(x,now,this.marketTape.generatedAt)?", out of date":"")).join("; "),text=values?"Last market closes on the macro desk’s wall: "+values+".":"No market closes are published.";if(a11y.textContent!==text)a11y.textContent=text;
 }
 updateMeetingStatus(){
  const el=document.getElementById("officeMeetingStatus");if(!el)return;let text="Free",title="No session is running.";
  if(this.meeting&&this.meeting.active){const expected=this.meeting.participantRoles.length,arrived=this.agents.filter(agent=>agent.meetingAssigned&&!agent.path.length&&agent.target&&agent.col===agent.target[0]&&agent.row===agent.target[1]).length;text=this.meeting.session+(arrived<expected?", "+arrived+" of "+expected+" seated":", "+expected+(expected===1?" agent":" agents")+(this.meeting.endsAt?" until "+wibTime(new Date(this.meeting.endsAt)):""));title="In the room: "+this.meeting.participantRoles.map(role=>ROLE_NAMES.get(role)).filter(Boolean).join(", ")+".";}
  else{const returning=this.agents.filter(agent=>agent.returningMeeting).length;if(returning){text="Session over, "+returning+" walking back";title=(this.meetingExit&&this.meetingExit.session?this.meetingExit.session+" has ended. ":"")+"The agents are returning to their desks.";}else this.meetingExit=null;}
  if(el.textContent!==text)el.textContent=text;el.title=title;
 }
 updateA11y(){
  const list=document.getElementById("officeAgentList"),sum=document.getElementById("officeRosterSummary");if(!list||!this.state)return;const frag=document.createDocumentFragment(),runtime=new Map(this.agents.map(agent=>[agent.role,agent]));
  for(const base of this.state.agents){const a=runtime.get(base.role)||base,li=document.createElement("li"),b=document.createElement("b"),span=document.createElement("span"),seated=a.meetingAssigned&&!a.path.length&&a.target&&a.col===a.target[0]&&a.row===a.target[1],desk=a.lifecycle||safeDeskClock(a.role);
   const place=a.meetingAssigned?(seated?"In the meeting room":"Walking to the meeting room"):a.returningMeeting?"Walking back from the meeting room":a.dutyPhase==="observed_working"?"Working at the desk now":"Working at the desk";
   b.textContent=a.name;span.textContent=a.roleLabel+". "+place+", "+desk.hub+" time "+desk.deskTime+".";li.append(b,span);frag.append(li);}list.replaceChildren(frag);if(sum)sum.textContent="The roster as a list: "+this.state.agents.length+" agents";
 }
 snapAll(){for(const a of this.agents){if(a.target){a.col=a.target[0];a.row=a.target[1];a.x=(a.col+.5)*TILE;a.y=(a.row+.5)*TILE;a.path=[];a.progress=0;a.returningMeeting=false;a.lifecycleMove=false;a.controlledMove=!!(a.meetingAssigned||a.handoffMove);}}this.updateMeetingStatus();this.updateA11y();}
 setRouteVisible(value){this.routeVisible=!!value;this.ensureLoop();}
 shouldRun(){return !this.reduced&&!document.hidden&&this.routeVisible&&this.intersecting;}
 refreshShouldRun(){return !document.hidden&&this.routeVisible&&this.intersecting;}
 ensureRefreshTimer(){
  const run=this.refreshShouldRun();if(!run&&this.meetingTimer){window.clearTimeout(this.meetingTimer);this.meetingTimer=0;return;}
  if(run&&!this.meetingTimer){const delay=60050-(Date.now()%60000);this.meetingTimer=window.setTimeout(()=>{this.meetingTimer=0;this.refreshMeeting();this.ensureRefreshTimer();},delay);}
 }
 ensureLoop(){
  this.ensureRefreshTimer();if(!this.ready)return;const run=this.shouldRun();
  if(run&&!this.raf){this.last=performance.now();this.raf=requestAnimationFrame(t=>this.tick(t));}
  if(!run&&this.raf){cancelAnimationFrame(this.raf);this.raf=0;this.draw();}
  if(!run)this.draw();
 }
 tick(now){
  this.raf=0;const walking=this.agents.some(a=>a.path.length),since=now-this.last;
  if(since>=(walking?30:95)){this.last=now;this.step(Math.min(.12,since/1000||0),now/1000);this.draw(now/1000);}
  if(this.shouldRun())this.raf=requestAnimationFrame(t=>this.tick(t));
 }
 step(dt,clock){
  const claimed=new Map();for(const a of this.agents){const cell=a.path.length&&a.progress>0?a.path[0]:[a.col,a.row];claimed.set(cell[0]+","+cell[1],a);}let completed=false;
  for(const a of this.agents){a.frameTime+=dt;if(a.path.length){if(a.routeDelay>0){a.routeDelay=Math.max(0,a.routeDelay-dt);continue;}const [nc,nr]=a.path[0],currentKey=a.col+","+a.row,nextKey=nc+","+nr;if(a.progress===0){const owner=claimed.get(nextKey);if(owner&&owner!==a){a.waitFrames=(a.waitFrames||0)+1;if(a.waitFrames>=24){const dynamicBlocked=new Set(this.blocked);for(const other of this.agents)if(other!==a){dynamicBlocked.add(other.col+","+other.row);if(other.path.length&&other.progress>0)dynamicBlocked.add(other.path[0][0]+","+other.path[0][1]);}const reroute=findPath(a.col,a.row,a.target[0],a.target[1],dynamicBlocked);if(reroute.length){a.path=reroute;a.routeDelay=(a.index%3)*.04;}a.waitFrames=0;}continue;}a.waitFrames=0;if(claimed.get(currentKey)===a)claimed.delete(currentKey);claimed.set(nextKey,a);}const dx=nc-a.col,dy=nr-a.row;a.dir=dx>0?"right":dx<0?"left":dy>0?"down":"up";a.progress+=dt*3.15;const t=Math.min(1,a.progress),fx=(a.col+.5)*TILE,fy=(a.row+.5)*TILE,tx=(nc+.5)*TILE,ty=(nr+.5)*TILE;a.x=fx+(tx-fx)*t;a.y=fy+(ty-fy)*t;if(a.progress>=1){a.col=nc;a.row=nr;a.x=tx;a.y=ty;a.path.shift();a.progress=0;if(!a.path.length){if(a.returningMeeting){a.returningMeeting=false;a.controlledMove=!!(a.meetingAssigned||a.handoffMove);const handoffActive=this.state&&this.state.handoff&&this.state.handoff.active&&this.state.handoff.fromRole===a.role;if(handoffActive)this.routeAgent(a,this.agents.indexOf(a),false);}completed=true;}}continue;}
   a.x=(a.col+.5)*TILE;a.y=(a.row+.5)*TILE;
  }if(completed){for(const a of this.agents)if(!a.path.length){a.lifecycleMove=false;if(!a.meetingAssigned&&!a.handoffMove&&!a.returningMeeting)a.controlledMove=false;}this.updateMeetingStatus();this.updateA11y();}
 }
 // ---- drawing. The room is painted once and kept; each frame adds only people, desks and screens ----
 tellTime(){
  const now=this.officeNow||this.currentTime(),minute=Math.floor(now.getTime()/60000);if(this.officeClocks&&this.officeClocks.minute===minute)return;
  this.officeClocks={minute,times:["America/New_York","Europe/London","Asia/Jakarta"].map(zone=>{try{return new Intl.DateTimeFormat("en-GB",{timeZone:zone,hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(now);}catch(_){return "--:--";}})};
 }
 backdrop(){
  const key=[this.pal.id,this.officeClocks.minute,this.fontsReady?1:0,this.meeting&&this.meeting.active?this.meeting.startsAt:"",this.boardKey||""].join("|");if(this.layer&&this.layerKey===key)return this.layer;
  if(!this.layer){const layer=document.createElement("canvas");if(!layer||typeof layer.getContext!=="function")return null;layer.width=this.canvas.width;layer.height=this.canvas.height;this.layer=layer;}
  const c=this.layer.getContext("2d");c.setTransform(this.dpr,0,0,this.dpr,0,0);c.imageSmoothingEnabled=false;this.drawOffice(c);this.layerKey=key;return this.layer;
 }
 draw(clock=0){
  const c=this.ctx;this.pal=themeColours();this.tellTime();c.save();c.setTransform(this.dpr,0,0,this.dpr,0,0);c.imageSmoothingEnabled=false;
  const layer=this.backdrop();if(layer)c.drawImage(layer,0,0,W,H);else this.drawOffice(c);
  // Whoever stands lower on the picture is nearer to us, so everything that can overlap is sorted by its feet.
  const things=[];for(const desk of DESKS)things.push([(desk.point[1]+.5)*TILE+24,()=>this.desk(c,desk,clock)]);
  for(const [col,row] of MEETING_SEATS)if(row>MEETING_TABLE.y)things.push([(row+.5)*TILE+10,()=>this.chairBack(c,(col+.5)*TILE,(row+.5)*TILE)]);
  for(const a of this.agents)things.push([a.y+8,()=>this.drawAgent(c,a,clock)]);
  things.sort((a,b)=>a[0]-b[0]);for(const thing of things)thing[1]();
  for(const a of this.agents)if(a.path.length){if(!(a.routeDelay>0)||a.progress>0)this.nameTag(c,a,Math.round(a.y)-66);}else if(a.meetingAssigned)this.nameTag(c,a,a.row<MEETING_TABLE.y?Math.round(a.y)-71:Math.round(a.y)+13);
  this.serverLights(c,clock);c.restore();
 }
 fill(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h);}
 text(c,value,x,y,size,color,opts){
  const o=opts||{};c.font=(o.weight||400)+" "+size+"px "+FACE;c.textAlign=o.align||"left";c.textBaseline="middle";c.fillStyle=color;if(o.max)c.fillText(value,x,y,o.max);else c.fillText(value,x,y);c.textAlign="left";
 }
 picture(c,name,x,y,color){                  // a framed drawing on the wall, two canvas pixels to the dot
  const rows=PICTURES[name],w=rows[0].length*2,h=rows.length*2;this.fill(c,this.pal.woodDark,x-6,y-6,w+12,h+12);this.fill(c,this.pal.paper,x-4,y-4,w+8,h+8);
  rows.forEach((row,r)=>{for(let i=0;i<row.length;i++){const dot=row[i];if(dot===".")continue;this.fill(c,dot==="#"?color:dot==="+"?"#F7FAFA":"#24333B",x+i*2,y+r*2,2,2);}});
 }
 drawOffice(c){
  const p=this.pal;this.fill(c,p.out,0,0,W,H);
  this.building(c,16,0,1408,552);this.building(c,16,600,1408,288);
  this.text(c,"South Research",32,578,17,p.ink,{weight:600});const beside=32+Math.ceil(c.measureText("South Research").width)+14;this.text(c,"The floor below covers every company listed in Jakarta, one desk per sector",beside,579,13,p.muted);
  this.frontWall(c);for(const z of ZONES)this.room(c,z);this.meetingRoom(c);this.furniture(c);
  for(const desk of DESKS)this.deskBack(c,desk);
 }
 building(c,x,y,w,h){
  const p=this.pal;this.fill(c,p.edge,x,y,w,h);this.fill(c,p.floor,x+4,y+4,w-8,h-8);
  c.fillStyle=p.floorLine;for(let yy=y+4;yy<y+h-8;yy+=32){c.fillRect(x+4,yy,w-8,2);for(let xx=x+4+((yy-y)%64?32:0);xx<x+w-8;xx+=64)c.fillRect(xx,yy,2,32);}
 }
 frontWall(c){                               // the long outer wall: windows on two cities, each at its own local time
  const p=this.pal;this.fill(c,p.wall,20,4,1400,124);this.fill(c,p.wallLow,20,112,1400,16);this.fill(c,p.edge,20,126,1400,2);
  this.cityWindow(c,"ny",40,16,132,88,this.officeClocks.times[0]);this.resultsBoard(c,"GLOBAL",188,14,212,92);
  this.cityWindow(c,"jkt",1064,16,132,88,this.officeClocks.times[2]);this.resultsBoard(c,"INDO",1208,14,196,92);
 }
 cityWindow(c,city,x,y,w,h,time){
  const p=this.pal,hour=Number(String(time).slice(0,2))+Number(String(time).slice(3,5))/60,part=!Number.isFinite(hour)?"night":hour>=6.5&&hour<17.5?"day":(hour>=5.25&&hour<6.5)||(hour>=17.5&&hour<18.75)?"dusk":"night";
  const sky=p.sky[part],far=p.city[part][1],near=p.city[part][0],lit=p.lit[part];this.fill(c,p.edge,x-4,y-4,w+8,h+8);
  const steps=11,mix=k=>"rgb("+[1,3,5].map(i=>Math.round(parseInt(sky[0].slice(i,i+2),16)*(1-k)+parseInt(sky[1].slice(i,i+2),16)*k)).join(",")+")";for(let i=0;i<steps;i++)this.fill(c,mix(i/(steps-1)),x,y+i*h/steps,w,h/steps+1);
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();const base=y+h;
  if(part==="night"){c.fillStyle="rgba(233,242,245,.7)";for(const [sx,sy] of [[14,10],[40,22],[66,8],[92,16],[118,26],[26,34],[106,6]])c.fillRect(x+sx,y+sy,2,2);}
  if(part==="day")this.fill(c,"rgba(255,255,255,.35)",x+18,y+16,26,4),this.fill(c,"rgba(255,255,255,.35)",x+26,y+12,14,4),this.fill(c,"rgba(255,255,255,.28)",x+88,y+26,24,4);
  const back=city==="ny"?[[0,30],[14,38],[30,26],[44,44],[60,32],[78,40],[94,28],[108,42],[122,30]]:[[0,22],[16,34],[34,20],[50,28],[82,30],[98,24],[114,34]];for(const [bx,bh] of back)this.fill(c,far,x+bx,base-bh,14,bh);
  const front=city==="ny"?[[4,16,26],[24,12,34],[38,20,22],[84,16,30],[102,12,40],[116,16,24]]:[[2,14,28],[20,16,44],[40,12,24],[88,14,48],[106,12,30],[120,12,40]];
  for(const [bx,bw,bh] of front){this.fill(c,near,x+bx,base-bh,bw,bh);if(part!=="day")for(let wy=base-bh+4;wy<base-4;wy+=6)for(let wx=x+bx+2;wx<x+bx+bw-2;wx+=4)if((wx*7+wy*13)%5<2)this.fill(c,lit,wx,wy,2,2);}
  if(city==="ny"){const t=x+66;this.fill(c,near,t-8,base-44,16,44);this.fill(c,near,t-6,base-56,12,12);this.fill(c,near,t-2,base-66,4,10);this.fill(c,near,t-1,base-78,2,12);if(part!=="day"){this.fill(c,lit,t-4,base-54,8,2);for(let wy=base-40;wy<base-4;wy+=6)for(let wx=t-6;wx<t+6;wx+=4)if((wx+wy)%3)this.fill(c,lit,wx,wy,2,2);}}
  else{const t=x+68;this.fill(c,near,t-14,base-10,28,10);this.fill(c,near,t-10,base-16,20,6);this.fill(c,near,t-2,base-62,4,48);this.fill(c,near,t-6,base-66,12,4);this.fill(c,"#F3B84B",t-2,base-72,4,6);this.fill(c,"#FFE2A0",t-1,base-76,2,4);}
  c.restore();this.fill(c,p.edge,x+44,y,2,h);this.fill(c,p.edge,x+88,y,2,h);this.fill(c,"rgba(255,255,255,.08)",x+4,y+4,6,h-8);
 }
 board(c,x,y,w,h){this.fill(c,"rgba(0,0,0,.25)",x+2,y+4,w,h);this.fill(c,BOARD.edge,x-2,y-2,w+4,h+4);this.fill(c,BOARD.face,x,y,w,h);}
 resultsBoard(c,book,x,y,w,h){               // each book against its benchmark, from the published figures
  const b=this.books[book]||{},own=finiteNumber(b.since_inception_pct),bench=finiteNumber(b.bench_since_inception_pct),south=book==="INDO",name=south?"South Book":"North Book";this.board(c,x,y,w,h);
  this.text(c,name+(this.since?" since "+this.since:""),x+10,y+13,13,BOARD.ink,{weight:600,max:w-20});
  if(b.since_inception_pct==null||own==null){this.text(c,"No results published",x+10,y+48,12.5,BOARD.muted);return;}
  const rows=[["Book",own,south?BOARD.south:BOARD.north]];if(b.bench_since_inception_pct!=null&&bench!=null)rows.push([south?"Jakarta index":"Benchmark",bench,BOARD.bench]);
  const left=x+78,right=x+w-62,low=Math.min(0,...rows.map(r=>r[1])),high=Math.max(0,...rows.map(r=>r[1])),span=high-low||1,at=v=>left+(v-low)/span*(right-left);
  rows.forEach(([label,value,color],i)=>{const cy=y+38+i*20,a=at(Math.min(0,value)),z=at(Math.max(0,value));this.text(c,label,x+10,cy,12,BOARD.muted,{max:66});this.fill(c,color,a,cy-5,Math.max(2,z-a),10);this.text(c,pct(value),x+w-10,cy,13,BOARD.ink,{weight:600,align:"right",max:46});});
  this.fill(c,BOARD.muted,at(0)-1,y+28,1,rows.length*20);
  if(rows.length>1){const lead=own-bench;this.text(c,Math.abs(lead).toFixed(2)+(lead>=0?" points ahead":" points behind"),x+10,y+h-11,12.5,lead>=0?BOARD.up:BOARD.down,{weight:500,max:w-20});}
 }
 room(c,z){
  const p=this.pal,tone=p.tone[z.tone],x=z.x*TILE,y=z.y*TILE,w=z.w*TILE,h=z.h*TILE,wall=(z.wall||0)*TILE,floorY=y+wall;
  this.fill(c,tone.carpet,x,floorY,w,h-wall);c.fillStyle=tone.weave;for(let yy=floorY+8;yy<y+h-4;yy+=16)for(let xx=x+8+((yy-floorY-8)%32?16:0);xx<x+w-6;xx+=32)c.fillRect(xx,yy,4,2);
  const gate=z.door,span=2*TILE,gx=gate.side==="left"?x:gate.side==="right"?x+w-4:x+gate.at*TILE,gy=gate.side==="top"?y:gate.side==="bottom"?y+h-4:y+gate.at*TILE;
  if(!wall){                                  // the two trading desks are open: a low partition with an opening
   this.fill(c,tone.line,x,y+h-4,w,4);const side=gate.side==="right"?x+w-4:x;this.fill(c,tone.line,side,floorY,4,gate.at*TILE);this.fill(c,tone.line,side,gy+span,4,h-gate.at*TILE-span);
   this.text(c,z.label,x+w/2,y+18,14,tone.text,{weight:600,align:"center"});const held=this.podFact(z.key==="south"?"INDO":"GLOBAL");if(held)this.text(c,held,x+w/2,y+35,12.5,p.muted,{align:"center"});return;
  }
  this.fill(c,p.wall,x,y,w,wall);this.fill(c,p.wallLow,x,floorY-10,w,10);this.fill(c,tone.line,x,y,w,4);this.fill(c,p.edge,x,floorY-2,w,2);this.fill(c,p.shade,x,floorY,w,6);
  this.fill(c,p.edge,x,y+4,4,h-4);this.fill(c,p.edge,x+w-4,y+4,4,h-4);this.fill(c,p.edge,x,y+h-4,w,4);
  if(gate.side==="top"){this.fill(c,p.edge,gx-4,y+4,span+8,wall-4);this.fill(c,p.floor,gx,y,span,wall+2);this.fill(c,p.shade,gx,y,span,6);const rest=x+w-gx-span;if(rest<=20)this.fill(c,p.edge,gx+span,y+4,rest,wall-4);}
  else{this.fill(c,p.floor,gx,gy,span,4);}
  if(ART[z.key])this.picture(c,ART[z.key][0],gx-46,y+13,ART[z.key][1]);const fact=this.wallFact(z.key);this.text(c,z.label,x+14,y+(wall>48?20:fact?19:27),14,p.ink,{weight:600});if(fact)this.text(c,fact,x+14,y+34,12,p.muted,{max:z.key==="bullpen"?200:gx-x-24-(ART[z.key]?44:0)});
 }
 podFact(book){                              // "6 names, 20% invested"
  const b=this.books[book];if(!b||b.n_names==null||b.gross_exposure_pct==null)return "";const n=Number(b.n_names),share=Number(b.gross_exposure_pct);if(!Number.isFinite(n)||!Number.isFinite(share))return "";
  return n===0?"Holds nothing now, all in cash":"Holds "+n+(n===1?" name, ":" names, ")+share.toFixed(0)+"% invested";
 }
 wallFact(key){                              // one line of the fund's own record on each room's wall; nothing when it is not published
  const f=this.facts,n=value=>value==null||!Number.isFinite(Number(value))?null:Number(value),say=(value,one,many)=>n(value)==null?"":Number(value).toLocaleString("en-US")+" "+(Number(value)===1?one:many);
  if(key==="bear")return say(f.cases,"case attacked","cases attacked");if(key==="judge")return n(f.rejected)==null||n(f.approved)==null?"":f.rejected+" rejected, "+f.approved+" approved";
  if(key==="risk"){const d=finiteNumber(this.books.INDO&&this.books.INDO.drawdown_pct),g=finiteNumber(this.books.GLOBAL&&this.books.GLOBAL.drawdown_pct);if(!this.books.INDO||!this.books.GLOBAL||d==null||g==null)return "";const south=Math.abs(d)>=Math.abs(g),v=Math.abs(south?d:g);return v<.005?"Both books at their peak":(south?"South ":"North ")+v.toFixed(1)+"% below its peak";}
  if(key==="ops")return say(f.trades,"trade on the record","trades on the record");if(key==="post")return say(f.lessons,"lesson written","lessons written");if(key==="dir")return say(f.reports,"report published","reports published");
  if(key==="review")return "Two checks per report";if(key==="news")return "Flags outdated reports";if(key==="bullpen")return "11 desks, one per sector";return "";
 }
 meetingRoom(c){
  const p=this.pal,room=MEETING_ROOM,x=room.x*TILE,y=room.y*TILE,w=room.w*TILE,h=room.h*TILE,active=!!(this.meeting&&this.meeting.active),doorX=(room.x+Math.floor(room.w/2)-1)*TILE,doorY=(room.y+Math.floor(room.h/2)-1)*TILE,span=3*TILE;
  this.fill(c,p.glassFill,x,y,w,h);c.fillStyle=p.floorLine;for(let yy=y+8;yy<y+h;yy+=16)c.fillRect(x+4,yy,w-8,2);
  c.fillStyle=p.glass;for(const [a,b,d,e] of [[x,y,doorX-x,4],[doorX+span,y,x+w-doorX-span,4],[x,y+h-4,doorX-x,4],[doorX+span,y+h-4,x+w-doorX-span,4],[x,y,4,doorY-y],[x,doorY+span,4,y+h-doorY-span],[x+w-4,y,4,doorY-y],[x+w-4,doorY+span,4,y+h-doorY-span]])c.fillRect(a,b,d,e);
  const state=active?"Meeting room: "+this.meeting.session.toLowerCase().replace("south","South").replace("north","North")+(this.meeting.endsAt?", until "+wibTime(new Date(this.meeting.endsAt)):""):"Meeting room, free";
  this.text(c,state,x+2,y+h+15,13,active?p.tone.shared.text:p.ink2,{weight:active?600:500});
  const tx=MEETING_TABLE.x*TILE,ty=MEETING_TABLE.y*TILE,tw=MEETING_TABLE.w*TILE,th=MEETING_TABLE.h*TILE;
  for(const [col,row] of MEETING_SEATS)if(row<MEETING_TABLE.y){const cx=(col+.5)*TILE,cy=(row+.5)*TILE;this.fill(c,p.metalDark,cx-14,cy-24,28,28);this.fill(c,p.chair,cx-12,cy-22,24,22);}
  this.fill(c,p.shade,tx+4,ty+th,tw-8,10);this.fill(c,p.woodDark,tx,ty+th-8,tw,12);this.fill(c,p.wood,tx,ty-4,tw,th-4);this.fill(c,p.woodLight,tx,ty-4,tw,2);
  for(const [col,row] of MEETING_SEATS){const cx=(col+.5)*TILE,top=row<MEETING_TABLE.y,yy=top?ty+2:ty+12;this.fill(c,p.paper,cx-8,yy,14,8);this.fill(c,p.metalDark,cx-6,yy+2,8,1);this.fill(c,p.metalDark,cx-6,yy+4,6,1);this.fill(c,p.metal,cx+8,yy+2,4,6);}
  this.plant(c,x+w-34,y+22);
 }
 marketBoard(c,x,y,w,h){                     // the last closes the page publishes, one column each
  this.board(c,x,y,w,h);const items=(this.marketTape&&this.marketTape.available||[]).slice(0,5);if(!items.length){this.text(c,"No market closes published",x+w/2,y+h/2,12.5,BOARD.muted,{align:"center"});return;}
  const step=w/items.length;items.forEach((item,i)=>{const left=x+i*step+10,down=/^-/.test(item.change||"");if(i)this.fill(c,BOARD.line,x+i*step,y+6,2,h-12);this.text(c,TAPE_NAMES[item.symbol]||item.label||item.symbol,left,y+12,12,BOARD.muted,{max:step-16});this.text(c,item.value,left,y+28,14,BOARD.ink,{weight:600,max:58});if(item.change)this.text(c,item.change.replace("-",MINUS),x+(i+1)*step-8,y+28,12.5,marketItemStale(item,this.officeNow||this.currentTime(),this.marketTape.generatedAt)?BOARD.muted:down?BOARD.down:BOARD.up,{align:"right",max:46});});
 }
 coverageBoard(c,x,y,w,h){                   // how much of the Jakarta market has a published report
  const done=Number(this.facts.reports),all=Number(this.facts.universe);if(!(done>=0&&all>0))return;this.board(c,x,y,w,h);
  this.text(c,done.toLocaleString("en-US")+" of "+all.toLocaleString("en-US")+" listed companies have a report",x+10,y+h/2,13,BOARD.ink,{weight:500});const bx=x+270,bw=w-282;this.fill(c,BOARD.line,bx,y+h/2-5,bw,10);this.fill(c,BOARD.south,bx,y+h/2-5,Math.max(2,Math.round(bw*Math.min(1,done/all)/2)*2),10);
 }
 furniture(c){
  const p=this.pal,low=38*TILE;
  this.marketBoard(c,446,45,564,38);const times=this.officeClocks.times;["New York","London","Jakarta"].forEach((city,i)=>{const right=1010-(2-i)*112;this.text(c,times[i],right,32,14,p.ink,{weight:600,align:"right"});this.text(c,city,right-38,32,12.5,p.muted,{align:"right"});});
  this.easel(c,58,424);this.shelf(c,322,420,60,64,"books");this.cabinet(c,600,430,52,54,"#A8504A");this.racks(c,884,412);this.shelf(c,1154,420,60,64,"boxes");
  for(const x of [270,542,830,1102,1374])this.plant(c,x,494);this.plant(c,396,146);this.plant(c,1032,146);this.plant(c,40,142);this.plant(c,1382,142);this.cooler(c,396,276);this.printer(c,1072,452);
  this.notes(c,52,668);this.sofa(c,88,828,96);this.plant(c,222,832);this.coverageBoard(c,456,low+12,496,26);this.shelf(c,276,824,48,44,"books");this.shelf(c,956,824,48,44,"books");this.plant(c,340,832);this.plant(c,922,832);
  this.cabinet(c,1034,824,32,44,"#B8437D");this.plant(c,1182,832);this.newsWall(c,1232,672);this.cabinet(c,1238,824,44,44,"#B07A1E");this.plant(c,1374,832);
 }
 plant(c,x,y){const p=this.pal;this.fill(c,p.shade,x-2,y+34,24,4);this.fill(c,p.pot,x+2,y+22,16,14);this.fill(c,p.woodDark,x+2,y+22,16,2);const leaf=[[6,2,8,8],[0,8,8,8],[12,6,8,10],[4,12,12,10],[-2,14,6,6],[16,14,6,6]];leaf.forEach(([a,b,w,h],i)=>this.fill(c,p.leaf[i%3],x+a,y+b,w,h));}
 shelf(c,x,y,w,h,kind){
  const p=this.pal,spines=["#B8574E","#D9A44A","#4A9FE3","#3FA399","#C9528F","#8FA8B3"];this.fill(c,p.shade,x-2,y+h,w+4,4);this.fill(c,p.woodDark,x,y,w,h);const rows=Math.floor(h/22);
  for(let r=0;r<rows;r++){const top=y+4+r*Math.floor((h-4)/rows),sh=Math.floor((h-4)/rows)-4;this.fill(c,"rgba(0,0,0,.35)",x+4,top,w-8,sh);
   if(kind==="boxes")for(let k=0,xx=x+6;xx+14<=x+w-4;k++,xx+=16){this.fill(c,(k+r)%3?p.wood:p.woodLight,xx,top+sh-12,14,12);this.fill(c,p.paper,xx+4,top+sh-8,6,2);}
   else for(let k=0,xx=x+6;xx+4<=x+w-6;k++,xx+=(k%4===3?6:4)){const bh=sh-2-(k*5+r*3)%5;this.fill(c,spines[(k*2+r)%6],xx,top+sh-bh,(k%4===3?4:2)+0,bh);}
   this.fill(c,p.wood,x+2,top+sh,w-4,2);}
 }
 cabinet(c,x,y,w,h,mark){const p=this.pal;this.fill(c,p.shade,x-2,y+h,w+4,4);this.fill(c,p.metalDark,x,y,w,h);this.fill(c,p.metal,x+2,y+2,w-4,h-4);const rows=3,step=(h-4)/rows;for(let r=0;r<rows;r++){this.fill(c,p.metalDark,x+2,y+2+r*step,w-4,2);this.fill(c,p.paper,x+w/2-8,y+8+r*step,16,4);this.fill(c,mark,x+w/2-8,y+8+r*step,4,4);}}
 easel(c,x,y){                               // a chart with a falling line: the Bear's side of the argument
  const p=this.pal;this.fill(c,p.shade,x-4,y+62,60,4);this.fill(c,p.woodDark,x+4,y+44,4,20);this.fill(c,p.woodDark,x+44,y+44,4,20);this.fill(c,p.woodDark,x-4,y-2,60,48);this.fill(c,"#F7FAFA",x-2,y,56,44);this.fill(c,"#B9C7CD",x+4,y+6,2,32);this.fill(c,"#B9C7CD",x+4,y+36,44,2);
  [10,12,9,15,14,20,19,26,25,31].forEach((d,i)=>this.fill(c,"#C23B2E",x+8+i*4,y+d-2,4,4));
 }
 racks(c,x,y){const p=this.pal;this.fill(c,p.shade,x-2,y+72,72,4);for(const dx of [0,36]){this.fill(c,"#0A1A22",x+dx,y,32,72);this.fill(c,"#24424F",x+dx,y,32,2);for(let k=0;k<8;k++)this.fill(c,"#17323D",x+dx+4,y+6+k*8,24,6);}}
 serverLights(c,clock){for(const dx of [0,36])for(let k=0;k<8;k++){const on=(Math.floor(clock*1.6)+k*5+dx)%7;this.fill(c,on<5?"#4FC98F":on<6?"#F3B84B":"#24424F",884+dx+6,412+8+k*8,2,2);this.fill(c,on%2?"#4FC98F":"#24424F",884+dx+10,412+8+k*8,2,2);}}
 cooler(c,x,y){const p=this.pal;this.fill(c,p.shade,x-2,y+36,22,4);this.fill(c,"rgba(134,198,245,.75)",x+3,y-8,12,16);this.fill(c,p.paper,x,y+8,18,28);this.fill(c,p.metalDark,x+4,y+14,10,6);}
 printer(c,x,y){const p=this.pal;this.fill(c,p.shade,x-2,y+34,44,4);this.fill(c,p.woodDark,x,y+14,40,20);this.fill(c,p.metalDark,x+4,y,32,16);this.fill(c,p.metal,x+4,y,32,4);this.fill(c,p.paper,x+10,y+8,20,6);}
 notes(c,x,y){const p=this.pal,ink=["#F3B84B","#86C6F5","#F28ABB","#83D3CA"];this.fill(c,p.shade,x-4,y+64,76,4);this.fill(c,p.woodDark,x+4,y+50,4,16);this.fill(c,p.woodDark,x+60,y+50,4,16);this.fill(c,p.woodDark,x-4,y-4,76,56);this.fill(c,"#F7FAFA",x-2,y-2,72,52);for(let k=0;k<3;k++){this.fill(c,"#D5DFE3",x+22+k*22-22,y+4,18,2);for(let r=0;r<3-(k===2?1:0);r++)this.fill(c,ink[(k*2+r)%4],x+k*22+2,y+10+r*12,14,10);}}
 sofa(c,x,y,w){const p=this.pal;this.fill(c,p.shade,x,y+34,w,4);this.fill(c,p.metalDark,x,y+8,w,26);this.fill(c,p.metal,x+4,y,w-8,18);this.fill(c,p.chair,x+8,y+18,w-16,10);this.fill(c,p.metalDark,x+w/2-1,y+18,2,10);this.fill(c,p.tone.south.line,x+16,y+8,14,12);}
 newsWall(c,x,y){const p=this.pal;this.fill(c,p.shade,x+6,y+58,44,4);this.fill(c,p.metalDark,x+26,y+40,4,18);this.fill(c,p.metalDark,x+14,y+56,28,4);this.board(c,x,y,56,40);this.fill(c,BOARD.south,x+4,y+5,30,3);for(let k=0;k<4;k++)this.fill(c,BOARD.line,x+4,y+13+k*6,k%2?40:48,2);}
 // ---- desks: the chair is part of the room; screens and desk top are drawn with the people ----
 deskBack(c,desk){
  const p=this.pal,cx=(desk.point[0]+.5)*TILE,cy=(desk.point[1]+.5)*TILE,name=this.nameOf(desk.role),member=MEMBERS.get(desk.role),half=desk.compact?34:42;
  this.fill(c,p.shade,cx-half+2,cy+28,half*2-4,4);this.fill(c,p.metalDark,cx-14,cy-26,28,30);this.fill(c,p.chair,cx-12,cy-24,24,24);
  if(desk.point[1]<10){this.text(c,name,cx+half+10,cy+6,13.5,p.ink,{weight:600});this.text(c,member.job,cx+half+10,cy+21,12,p.muted);return;}
  this.text(c,name,cx,cy+42,13.5,p.ink,{weight:600,align:"center",max:108});if(member.job)this.text(c,member.job,cx,cy+56,12,p.muted,{align:"center",max:108});
 }
 screen(c,x,y,w,h,kind,tone,clock){
  this.fill(c,"#040B0F",x-2,y-2,w+4,h+4);this.fill(c,BOARD.face,x,y,w,h);this.fill(c,tone,x,y,w,2);const beat=Math.floor(clock*.8)+kind*3;
  if(kind%3===0)for(let i=0;i<Math.floor(w/2)-1;i++){const v=(Math.sin((i+beat)*.7)+Math.sin((i+beat)*.31+kind))*.25+.5;this.fill(c,BOARD.up,x+2+i*2,y+h-4-Math.round(v*(h-10)/2)*2,2,2);}
  else if(kind%3===1)for(let i=0;i<Math.floor(w/4);i++){const v=2+((i*7+beat*3+kind)%5)*2;this.fill(c,i%3?"#4A9FE3":"#83D3CA",x+2+i*4,y+h-2-Math.min(v,h-6),2,Math.min(v,h-6));}
  else for(let i=0;i*4+6<h-2;i++){this.fill(c,"#5D7986",x+2,y+5+i*4,Math.max(6,w-12-((i*5+beat)%4)*2),2);this.fill(c,(i+beat)%3?"#5D7986":BOARD.south,x+w-6,y+5+i*4,4,2);}
 }
 desk(c,desk,clock){
  const p=this.pal,cx=(desk.point[0]+.5)*TILE,cy=(desk.point[1]+.5)*TILE,half=desk.compact?34:42,tone=p.tone[desk.tone].line,mw=desk.compact?18:24,mh=desk.compact?16:18;
  for(const side of [-1,1]){const mx=side<0?cx-half+2:cx+half-2-mw;for(let level=0;level<desk.screens;level++)this.screen(c,mx,cy-2-mh-level*(mh+6)-4,mw,mh,desk.seed+(side>0?1:0)+level*2,tone,clock);this.fill(c,"#040B0F",mx+mw/2-2,cy-6,4,8);}
  this.fill(c,p.wood,cx-half,cy+2,half*2,14);this.fill(c,p.woodLight,cx-half,cy+2,half*2,2);this.fill(c,p.woodDark,cx-half,cy+16,half*2,12);this.fill(c,tone,cx-half,cy+16,half*2,2);
  this.fill(c,"#12242C",cx-14,cy+6,28,8);const agent=this.agents.find(a=>a.role===desk.role&&!a.path.length&&!a.meetingAssigned),beat=Math.floor(clock*5)+desk.seed;for(let k=0;k<6;k++)this.fill(c,agent&&agent.visualMode==="type"&&(k+beat)%3===0?"#C4D6DD":"#4B6570",cx-12+k*4,cy+8,2,2);
  this.fill(c,p.paper,cx-half+6,cy+6,10,8);this.fill(c,"#7D98A5",cx-half+8,cy+8,6,1);this.fill(c,"#7D98A5",cx-half+8,cy+10,4,1);this.fill(c,desk.seed%2?"#B8574E":"#E9F2F5",cx+half-14,cy+6,6,6);this.fill(c,"#3B2A20",cx+half-13,cy+7,4,2);
 }
 chairBack(c,cx,cy){this.fill(c,this.pal.metalDark,cx-14,cy-10,28,22);this.fill(c,this.pal.chair,cx-12,cy-8,24,16);}
 drawAgent(c,a,clock){
  if(!this.images[a.sheet])return;const walking=a.path.length>0,meeting=a.dutyPhase==="meeting",analyst=/^ANALYST_/.test(a.role);
  // At the desk everyone types and now and then stops to read; in the room each does what the job asks for.
  const mode=walking?"walk":meeting?(ROLE_ACTIVITY[a.role]||"read"):!analyst&&(Math.floor(clock/7)+a.index*3)%4===1?"read":"type";a.visualMode=mode;
  const dir=walking?a.dir:meeting&&a.target&&a.target[1]>MEETING_TABLE.y?"up":"down",row=dir==="up"?1:dir==="left"||dir==="right"?2:0;
  const frame=mode==="walk"?[0,1,2,1][Math.floor(a.frameTime/.16)%4]:mode==="type"?3+Math.floor(a.frameTime/.28+a.index*.5)%2:5+Math.floor(a.frameTime/1.4)%2;
  const x=Math.round(a.x),y=Math.round(a.y),sheet=(this.looks&&this.looks.get(a.role))||this.images[a.sheet];if(walking)this.fill(c,this.pal.shade,x-12,y+4,24,6);
  if(dir==="left"){c.save();c.translate(x,0);c.scale(-1,1);c.drawImage(sheet,frame*16,row*32,16,32,-16,y-55,32,64);c.restore();}else c.drawImage(sheet,frame*16,row*32,16,32,x-16,y-55,32,64);
  if(a.observedWork&&!walking)this.fill(c,BOARD.up,x+14,y-46,6,6);
 }
 nameTag(c,a,y){const p=this.pal,name=String(a.name||"").slice(0,14);c.font="600 12.5px "+FACE;const w=Math.ceil(c.measureText(name).width)+12,x=Math.max(20,Math.min(W-w-20,Math.round(a.x-w/2)));this.fill(c,p.plate,x,y,w,16);this.text(c,name,x+w/2,y+8,12.5,p.ink,{weight:600,align:"center"});}
 nameOf(role){const row=this.state&&this.state.agents.find(a=>a.role===role);return String(row&&row.name||ROLE_NAMES.get(role)||"").slice(0,16);}
 // ---- a card for the agent under the pointer ----
 wireTip(){
  const canvas=this.canvas,tip=document.getElementById("officeTip");if(!tip||typeof canvas.addEventListener!=="function"||typeof tip.replaceChildren!=="function")return;
  const hide=()=>{tip.hidden=true;this.tipRole=null;},show=event=>{
   const r=canvas.getBoundingClientRect(),scale=r.width/W;if(!scale)return hide();const x=(event.clientX-r.left)/scale,y=(event.clientY-r.top)/scale,a=this.agentAt(x,y);if(!a)return hide();
   if(this.tipRole!==a.role){this.tipRole=a.role;const line=(tag,value)=>{const node=document.createElement(tag);node.textContent=value;return node;},rows=[line("b",a.name),line("div",a.roleLabel),line("div",this.whereabouts(a)+".")],next=a.fixed?"Works between the fund’s sessions, every day.":this.nextFor(a.role);if(next)rows.push(line("div",next));tip.replaceChildren(...rows);tip.hidden=false;}
   const stage=canvas.parentElement,view=stage?stage.scrollLeft:0,room=stage?stage.clientWidth:r.width,left=a.x*scale+22*scale+6,top=(a.y-56)*scale,w=tip.offsetWidth||200,h=tip.offsetHeight||80;
   tip.style.left=Math.round(left+w>view+room-8?Math.max(view+8,a.x*scale-22*scale-6-w):left)+"px";tip.style.top=Math.round(Math.max(8,Math.min(r.height-h-8,top)))+"px";};
  canvas.addEventListener("pointermove",show);canvas.addEventListener("pointerdown",show);canvas.addEventListener("pointerleave",event=>{if(event.pointerType!=="touch")hide();});
 }
 agentAt(x,y){let best=null;for(const a of this.agents){const reach=a.path.length||a.meetingAssigned?10:62;if(Math.abs(x-a.x)<=44&&y>=a.y-60&&y<=a.y+reach){const d=Math.abs(x-a.x)+Math.abs(y-a.y+16)*.5;if(!best||d<best.d)best={a,d};}}return best&&best.a;}
 whereabouts(a){
  if(a.meetingAssigned)return a.path.length?"Walking to the meeting room":"In the meeting room";if(a.returningMeeting)return "Walking back from the meeting room";
  return "Working at the desk";
 }
 nextFor(role){const next=nextSessionFor(this.args&&this.args.structure,this.officeNow||this.currentTime(),role);return next?"Next session: "+next.session.toLowerCase().replace("south","South").replace("north","North")+", "+wibWhen(next.at,this.officeNow||this.currentTime())+", Jakarta time.":"";}
}

let floor=null;
function readonlyMeeting(value){return Object.freeze(Object.assign({},value,{participantRoles:Object.freeze([...(value.participantRoles||[])])}));}
function readonlyDeskClock(value){return Object.freeze({role:String(value&&value.role||""),hub:String(value&&value.hub||"Unassigned"),timeZone:value&&value.timeZone||null,weekday:String(value&&value.weekday||""),deskTime:String(value&&value.deskTime||"--:--"),phase:String(value&&value.phase||"working"),phaseLabel:String(value&&value.phaseLabel||"Working at the desk (illustrative)"),working:value&&typeof value.working==="boolean"?value.working:true,illustrative:true});}
window.SixSouthOffice=Object.freeze({
 render(args){if(!floor)floor=new Floor();if(floor&&floor.canvas)floor.update(args);},
 setVisible(value){if(floor&&floor.canvas)floor.setRouteVisible(value);},
 meetingAt(structure,iso){return readonlyMeeting(scheduleMeetingAt(structure,new Date(iso)));},
 deskClockAt(role,iso){const validDate=iso instanceof Date&&Number.isFinite(iso.getTime()),validString=typeof iso==="string"&&iso.trim()!==""&&Number.isFinite(new Date(iso).getTime()),when=validDate?new Date(iso.getTime()):validString?new Date(iso):new Date(NaN);return readonlyDeskClock(deskClockAt(role,when));},
 inspect(){if(!floor)return null;return Object.freeze({now:(floor.officeNow||floor.currentTime()).toISOString(),meeting:readonlyMeeting(floor.meeting),agents:Object.freeze(floor.agents.map(agent=>{const desk=agent.lifecycle||safeDeskClock(agent.role);return Object.freeze({role:agent.role,current:Object.freeze([agent.col,agent.row]),target:Object.freeze([...(agent.target||[])]),pathLength:agent.path.length,meetingAssigned:!!agent.meetingAssigned,returningMeeting:!!agent.returningMeeting,controlledMove:!!agent.controlledMove,dutyPhase:String(agent.dutyPhase||desk.phase),hub:String(desk.hub),timeZone:desk.timeZone,deskTime:String(desk.deskTime),visualMode:String(agent.visualMode||"idle"),routinePlace:String(agent.routinePlace||"")});}))});}
});
})();
