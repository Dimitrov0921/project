class Counter:
    total = 0
    
    def __init__(self, name):
        self.name = name 
        self.count = 0
    
        
        pass
    def click(self):
        self.count +=1
        Counter.total +=1
        
    def reset(self):
        self.count = 0
        
        pass
    
        
        


# Шалгаж үзэх
front = Counter("Гол хаалга")
back = Counter("Арын хаалга")
front.click()
front.click()
back.click()
print(front.count, back.count, Counter.total)
