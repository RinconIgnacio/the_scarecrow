#!/bin/zsh
# The pictures of the workshop's walls, boards, cloth, iron and maize: painted in numbers, nothing from outside. PY=python with numpy and pillow
cd "${0:A:h}/.." && exec "${PY:-python3}" art/shop/paint.py "$@"
