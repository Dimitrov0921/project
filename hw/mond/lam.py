def adder(x, y):
    return x + y
adder1 = lambda x, y : x + y 
print("adder:", adder(3, 4))
print("adder:", adder (5, 8))

data = [1, 3, 5, 2, 7, 4, 10]
print("data:", data)
def is_even(i):
    return i%2==0
d2=list(filter(is_even, data))
print("d2:", d2)


data = [1,4,5,8,9,3,6,10,2]
print("data:", data)
d1=list(map(lambda i: i+1, data))
print("d1", d1)


from functools import reduce
data=[1,3,5,6,7,8,9,10]
result=reduce(lambda total, value: total *value, data)
print(result)
